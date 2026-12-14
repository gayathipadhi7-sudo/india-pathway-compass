import { newPdf } from "./pdf-writer";
import type { ResumeData } from "./reports";

/** Builds a clean one-column A4 resume. */
export async function buildResumePdf(r: ResumeData): Promise<Blob> {
  const { write, gap, section, blob } = await newPdf();

  write(r.name || "Your name", 22, "bold", 10);
  write([r.email, r.phone, r.location].filter(Boolean).join("  |  "), 10, "normal", 80);
  write(r.links, 10, "normal", 80);

  if (r.summary.trim()) {
    section("Profile");
    write(r.summary, 10.5);
  }
  const blocks = (
    title: string,
    items: { title: string; place: string; period: string; details: string }[],
  ) => {
    const filled = items.filter((i) => i.title.trim());
    if (filled.length === 0) return;
    section(title);
    for (const item of filled) {
      write(item.title, 11, "bold");
      write([item.place, item.period].filter(Boolean).join("  |  "), 10, "italic", 80);
      for (const line of item.details.split("\n"))
        write(line.trim() ? `• ${line.trim()}` : "", 10.5);
      gap(5);
    }
  };
  blocks("Education", r.education);
  blocks("Experience", r.experience);
  blocks(
    "Projects",
    r.projects.map((p) => ({ ...p, place: "", period: "" })),
  );
  if (r.skills.length > 0) {
    section("Skills");
    write(r.skills.join(", "), 10.5);
  }
  if (r.achievements.length > 0) {
    section("Achievements");
    for (const a of r.achievements) write(`• ${a}`, 10.5);
  }
  return blob();
}
