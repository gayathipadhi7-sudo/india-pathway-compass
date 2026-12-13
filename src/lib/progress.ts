import type { Tables } from "@/integrations/supabase/types";

/** Share of the profile a student has filled in, 0–100. Each of the 10 parts counts equally. */
export function profileCompleteness(p: Tables<"profiles">, recordCount: number): number {
  const parts = [
    p.full_name.trim() !== "",
    p.state.trim() !== "",
    p.city.trim() !== "",
    p.education_stage !== "",
    p.current_course.trim() !== "",
    p.target_goal.trim() !== "",
    p.interests.length > 0,
    p.skills.length > 0,
    p.strengths.length > 0,
    recordCount > 0,
  ];
  return Math.round((parts.filter(Boolean).length / parts.length) * 100);
}

/** Share of roadmap steps marked done, 0–100. No steps means 0. */
export function roadmapProgress(steps: { done: boolean }[]): number {
  if (steps.length === 0) return 0;
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}
