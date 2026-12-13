import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/PageHeader";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { chatQuery, uid } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [{ title: "Career guide chat — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(chatQuery),
  component: Chat,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const STARTERS = [
  "Which course should I take next?",
  "What skills should I learn this year?",
  "How do I prepare for my first interview?",
];

function Chat() {
  const queryClient = useQueryClient();
  const { data: saved } = useSuspenseQuery(chatQuery);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<{ question: string; reply: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [saved.length, pending?.reply]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || pending) return;
    setInput("");
    setPending({ question: message, reply: "" });
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${data.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok || !response.body) {
        const problem: unknown = await response.json().catch(() => null);
        const error =
          typeof problem === "object" && problem !== null && "error" in problem
            ? String(problem.error)
            : "";
        throw new Error(error || "The guide could not reply. Please try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setPending({ question: message, reply });
      }
      window.__lovableEvents?.track?.("project.chat_message_sent", {});
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The guide could not reply. Please try again.");
      setInput(message);
    }
    await queryClient.invalidateQueries({ queryKey: chatQuery.queryKey });
    setPending(null);
  };

  const clear = async () => {
    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .eq("user_id", await uid());
    if (error) toast.error("The chat could not be cleared.");
    await queryClient.invalidateQueries({ queryKey: chatQuery.queryKey });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const messages = [
    ...saved,
    ...(pending
      ? [
          { id: "pending-q", role: "user", content: pending.question },
          { id: "pending-a", role: "assistant", content: pending.reply || "Thinking…" },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Career guide chat"
        description="Ask about courses, exams, skills or careers. The guide knows your profile, and your chat is saved."
        action={
          saved.length > 0 ? (
            <Button variant="outline" size="sm" onClick={clear} disabled={pending !== null}>
              Clear chat
            </Button>
          ) : undefined
        }
      />
      <div className="space-y-3 pb-40" aria-live="polite">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Start with a question, or try one of these:
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary"
                  onClick={() => void send(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card"
              }`}
            >
              {m.content}
            </p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={submit}
        className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-3 lg:left-64"
      >
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:px-4">
          <Textarea
            aria-label="Your message"
            rows={2}
            maxLength={4000}
            placeholder="Type your question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            disabled={pending !== null || !input.trim()}
          >
            <Send />
          </Button>
        </div>
      </form>
    </div>
  );
}
