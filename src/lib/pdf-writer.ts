/** A simple top-to-bottom A4 text writer. Uses a standard Latin font, so the text should be English. */
export async function newPdf() {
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
  const gap = (h: number) => {
    y += h;
  };
  const section = (title: string) => {
    y += 12;
    room(40);
    write(title.toUpperCase(), 10.5, "bold", 20);
    doc.setDrawColor(150);
    doc.line(M, y + 2, W - M, y + 2);
    y += 8;
  };
  return { write, gap, section, blob: (): Blob => doc.output("blob") };
}
