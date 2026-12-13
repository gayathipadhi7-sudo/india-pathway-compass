import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import {
  BASE_RULES,
  FEEDBACK_SPEC,
  REPORT_SPECS,
  aiErrorMessage,
  runJson,
  studentContext,
} from "./ai.server";
import { REPORT_KINDS, type AnswerFeedback } from "./reports";

const toJson = (value: unknown): NonNullable<Json> =>
  JSON.parse(JSON.stringify(value)) as NonNullable<Json>;

const stepsSchema = z.object({
  steps: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      skill: z.string(),
      duration: z.string(),
    }),
  ),
});

export const generateReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        kind: z.enum(REPORT_KINDS),
        target: z.string().trim().max(200).optional(),
        interviewType: z.string().trim().max(60).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const { supabase, userId } = context;
    const [profileRes, recordsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("academic_records").select("*").eq("user_id", userId).order("year"),
    ]);
    const profile = profileRes.data;
    if (!profile) return { ok: false, error: "Please complete your profile first." };

    let extra = "";
    if (data.kind === "skill_gap") {
      const target = data.target || profile.target_goal;
      if (!target) return { ok: false, error: "Enter the career or goal you want a roadmap for." };
      extra = `\n\nTarget career or goal: ${target}`;
    } else if (data.kind === "interview") {
      if (!data.target)
        return { ok: false, error: "Enter the role or course you are preparing for." };
      extra = `\n\nRole or course: ${data.target}\nInterview type: ${data.interviewType || "General"}`;
    } else if (data.kind === "resume_review") {
      const { data: resume } = await supabase
        .from("resumes")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();
      if (!resume) return { ok: false, error: "Save your resume first, then ask for a review." };
      extra = `\n\nResume:\n${JSON.stringify(resume.data)}`;
    }

    const spec = REPORT_SPECS[data.kind];
    let content: unknown;
    try {
      content = await runJson(
        spec.name,
        spec.schema,
        `${BASE_RULES}\n\nTask: ${spec.task}`,
        studentContext(profile, recordsRes.data ?? []) + extra,
      );
    } catch (error) {
      return { ok: false, error: aiErrorMessage(error) };
    }

    const saved = await supabase
      .from("ai_reports")
      .insert({ user_id: userId, kind: data.kind, content: toJson(content) });
    if (saved.error) {
      console.error(saved.error);
      return { ok: false, error: "The result could not be saved. Please try again." };
    }

    if (data.kind === "skill_gap") {
      const parsed = stepsSchema.safeParse(content);
      if (parsed.success) {
        await supabase.from("roadmap_steps").delete().eq("user_id", userId);
        const rows = parsed.data.steps.map((s, i) => ({ ...s, user_id: userId, position: i }));
        if (rows.length > 0) {
          const inserted = await supabase.from("roadmap_steps").insert(rows);
          if (inserted.error) console.error(inserted.error);
        }
      }
    }
    return { ok: true };
  });

export const evaluateAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        role: z.string().trim().min(1).max(200),
        question: z.string().trim().min(1).max(1000),
        answer: z.string().trim().min(1).max(4000),
      })
      .parse(d),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true; feedback: AnswerFeedback } | { ok: false; error: string }> => {
      try {
        const result = await runJson(
          FEEDBACK_SPEC.name,
          FEEDBACK_SPEC.schema,
          `${BASE_RULES}\n\nTask: Give feedback on the student's practice answer to an interview question. score is 0-10. sample_answer is a stronger version built only from what the student said, with placeholders in [brackets] where they must add their own facts.`,
          `Role or course: ${data.role}\nQuestion: ${data.question}\nStudent's answer: ${data.answer}`,
        );
        const feedback = z
          .object({
            score: z.number(),
            feedback: z.string(),
            strengths: z.array(z.string()),
            improvements: z.array(z.string()),
            sample_answer: z.string(),
          })
          .parse(result);
        const saved = await context.supabase.from("ai_reports").insert({
          user_id: context.userId,
          kind: "interview_feedback",
          content: toJson({ question: data.question, answer: data.answer, ...feedback }),
        });
        if (saved.error) console.error(saved.error);
        return { ok: true, feedback };
      } catch (error) {
        return { ok: false, error: aiErrorMessage(error) };
      }
    },
  );

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    // The user ID comes only from the verified session. Deleting the account removes the
    // profile, and every other table cascades from it.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) console.error(error);
    return { ok: !error };
  });
