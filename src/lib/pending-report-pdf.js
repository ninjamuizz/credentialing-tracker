// Landscape PDF listing every pending application.
export async function buildPendingReportPdf(rows, at) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const W = 842, H = 595, M = 36, red = [220, 40, 40], dark = [17, 24, 39], mut = [107, 114, 128];
  const cols = ["#", "Provider", "Practice", "Payer", "State", "Pending reason", "Note"];
  const widths = [26, 120, 120, 110, 40, 130, 224];
  let y = 0;
  const band = () => { doc.setFillColor(...red); doc.rect(0, 0, W, 6, "F"); };
  const head = () => {
    doc.setFillColor(249, 250, 251); doc.rect(M, y - 10, W - 2 * M, 18, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...mut);
    let x = M + 4; cols.forEach((c, i) => { doc.text(c, x, y + 2); x += widths[i]; });
    y += 18; doc.setFont("helvetica", "normal");
  };

  band();
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...dark);
  doc.text(`Pending Applications (${rows.length})`, M, 50);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...mut);
  doc.text(`Credentialing Tracker  |  Up to ${at.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}`, M, 68);
  y = 95; head();

  rows.forEach((r, index) => {
    doc.setFontSize(8.5);
    const cells = [index + 1, r.provider, r.practice, r.payer, r.state, r.reason, (r.note || "").slice(0, 220)]
      .map((c, i) => doc.splitTextToSize(String(c ?? ""), widths[i] - 8));
    const h = Math.max(...cells.map((c) => c.length)) * 11 + 6;
    if (y + h > H - 40) { doc.addPage(); band(); y = 40; head(); }
    doc.setTextColor(...dark);
    let x = M + 4; cells.forEach((c, i) => { doc.text(c, x, y); x += widths[i]; });
    y += h - 4; doc.setDrawColor(243, 244, 246); doc.line(M, y - 6, W - M, y - 6); y += 4;
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(...mut);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 18, { align: "right" });
    doc.text("Credentialing Tracker  |  Confidential", M, H - 18);
  }
  doc.save(`Pending-Report-${at.toISOString().slice(0, 10)}.pdf`);
}