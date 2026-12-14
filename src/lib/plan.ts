import { z } from "zod";
import type { CareersReport, PathwaysReport } from "./reports";

export type Career = CareersReport["careers"][number];
export type Pathway = PathwaysReport["pathways"][number];

/** The best-fitting careers first, by compatibility. */
export function topCareers(careers: Career[], count = 3): Career[] {
  return [...careers].sort((a, b) => b.compatibility - a.compatibility).slice(0, count);
}

/** The roadmap steps still to do, in roadmap order. */
export function nextSteps<T extends { done: boolean; position: number }>(
  steps: T[],
  count = 5,
): T[] {
  return steps
    .filter((s) => !s.done)
    .sort((a, b) => a.position - b.position)
    .slice(0, count);
}

const careerSchema = z.object({
  title: z.string(),
  description: z.string(),
  compatibility: z.number(),
  readiness: z.number(),
  why_match: z.string(),
  required_skills: z.array(z.string()),
  skills_you_have: z.array(z.string()),
  skills_missing: z.array(z.string()),
  typical_education: z.string(),
  first_steps: z.array(z.string()),
});

/**
 * Careers the student can compare: those in the latest result, plus saved favourites that an
 * older result produced. A title appears once; the latest result wins.
 */
export function comparableCareers(
  latest: Career[],
  saved: { kind: string; details: unknown }[],
): Career[] {
  const byTitle = new Map(latest.map((c) => [c.title, c]));
  for (const row of saved) {
    if (row.kind !== "career") continue;
    const parsed = careerSchema.safeParse(row.details);
    if (parsed.success && !byTitle.has(parsed.data.title)) {
      byTitle.set(parsed.data.title, parsed.data);
    }
  }
  return [...byTitle.values()];
}
