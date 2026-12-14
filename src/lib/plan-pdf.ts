import { newPdf } from "./pdf-writer";
import type { Career, Pathway } from "./plan";

export interface CareerPlan {
  name: string;
  about: string;
  favouriteCareers: string[];
  favouritePathways: string[];
  careers: Career[];
  pathways: Pathway[];
  strengths: string[];
  actions: string[];
  steps: { title: string; duration: string }[];
}

/** The student's career plan as a PDF they can keep, print or show a parent or teacher. */
export async function buildPlanPdf(p: CareerPlan): Promise<Blob> {
  const { write, gap, section, blob } = await newPdf();
  write("My career plan", 22, "bold", 10);
  write(
    [p.name, new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })]
      .filter(Boolean)
      .join("  |  "),
    10,
    "normal",
    80,
  );
  write(p.about, 10.5);

  if (p.favouriteCareers.length + p.favouritePathways.length > 0) {
    section("My favourites");
    if (p.favouriteCareers.length > 0) write(`Careers: ${p.favouriteCareers.join(", ")}`, 10.5);
    if (p.favouritePathways.length > 0) write(`Pathways: ${p.favouritePathways.join(", ")}`, 10.5);
  }
  if (p.careers.length > 0) {
    section("Top career matches");
    for (const c of p.careers) {
      write(c.title, 11, "bold");
      write(
        `Fit ${Math.round(c.compatibility)}%  |  Ready today ${Math.round(c.readiness)}%`,
        10,
        "italic",
        80,
      );
      write(c.why_match, 10.5);
      if (c.skills_missing.length > 0) write(`Skills to build: ${c.skills_missing.join(", ")}`, 10.5);
      for (const s of c.first_steps) write(`• ${s}`, 10.5);
      gap(6);
    }
  }
  if (p.pathways.length > 0) {
    section("Education pathways");
    for (const w of p.pathways) {
      write(w.title, 11, "bold");
      write([w.type, w.duration].filter(Boolean).join("  |  "), 10, "italic", 80);
      write(`Eligibility: ${w.eligibility}`, 10.5);
      if (w.entrance_exams.length > 0) write(`Entrance exams: ${w.entrance_exams.join(", ")}`, 10.5);
      gap(6);
    }
  }
  if (p.strengths.length > 0) {
    section("My strengths");
    for (const s of p.strengths) write(`• ${s}`, 10.5);
  }
  if (p.steps.length + p.actions.length > 0) {
    section("What I will do next");
    for (const s of p.steps) write(`• ${s.title}${s.duration ? ` (${s.duration})` : ""}`, 10.5);
    for (const a of p.actions) write(`• ${a}`, 10.5);
  }
  gap(14);
  write(
    "Made with PathFinder AI from my own profile. Scores are AI estimates and guidance, not a guarantee. Confirm eligibility, exam dates and fees on official websites.",
    9,
    "italic",
    110,
  );
  return blob();
}
