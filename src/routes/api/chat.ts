import { createFileRoute } from "@tanstack/react-router";
import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { BASE_RULES, aiErrorMessage, studentContext } from "@/lib/ai.server";
import { userFromRequest } from "@/lib/auth.server";

const bodySchema = z.object({ message: z.string().trim().min(1).max(4000) });

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await userFromRequest(request);
        if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return Response.json({ error: "Type a message first." }, { status: 400 });
        const { supabase, userId } = user;

        const [profileRes, recordsRes, historyRes] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
          supabase.from("academic_records").select("*").eq("user_id", userId).order("year"),
          supabase
            .from("chat_messages")
            .select("role, content")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);
        if (!profileRes.data)
          return Response.json({ error: "Please complete your profile first." }, { status: 400 });

        const saved = await supabase
          .from("chat_messages")
          .insert({ user_id: userId, role: "user", content: parsed.data.message });
        if (saved.error)
          return Response.json({ error: "Your message could not be saved." }, { status: 500 });

        const history = (historyRes.data ?? []).reverse().map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        }));

        let stream;
        try {
          stream = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: `${BASE_RULES}\n\nYou are chatting with the student below as their career guide. Answer the question asked, briefly and practically. Use plain text with short paragraphs and "-" bullets, no markdown symbols like ** or #. For live job openings, tell them to use the Opportunities page.\n\n${studentContext(profileRes.data, recordsRes.data ?? [])}`,
            input: [...history, { role: "user", content: parsed.data.message }],
            reasoning: { effort: "low" },
          });
        } catch (error) {
          return Response.json({ error: aiErrorMessage(error) }, { status: 502 });
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            let full = "";
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  full += event.delta;
                  controller.enqueue(encoder.encode(event.delta));
                }
              }
            } catch (error) {
              const note = `\n\n(${aiErrorMessage(error)})`;
              controller.enqueue(encoder.encode(note));
            }
            if (full) {
              const done = await supabase
                .from("chat_messages")
                .insert({ user_id: userId, role: "assistant", content: full });
              if (done.error) console.error(done.error);
            }
            controller.close();
          },
        });
        return new Response(body, {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
