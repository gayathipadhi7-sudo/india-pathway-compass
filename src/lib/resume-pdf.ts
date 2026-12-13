import type { ResumeData } from "./reports";

/** Builds a clean one-column A4 resume. Uses a standard Latin font, so write the resume in English. */
export async function buildResumePdf(r: ResumeData): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  let y = M;

  const room = (h: number) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };
  const write = (
    text: string,
    size: number,
    style: "normal" | "bold" | "italic" = "normal",
    gray = 30,
  ) => {
    if (!text.trim()) return;
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(gray);
    const lines = doc.splitTextToSize(text, W - 2 * M) as string[];
    for (const line of lines) {
      room(size * 1.4);
      doc.text(line, M, y + size);
      y += size * 1.4;
    }
  };
  const section = (title: string) => {
    y += 12;
    room(40);
    write(title.toUpperCase(), 10.5, "bold", 20);
    doc.setDrawColor(150);
    doc.line(M, y + 2, W - M, y + 2);
    y += 8;
  };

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
      y += 5;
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
  return doc.output("blob");
}
