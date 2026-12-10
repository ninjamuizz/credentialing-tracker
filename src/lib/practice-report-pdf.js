// Builds the practice report PDF: totals per practice, submitted counts and why applications are pending.
export async function buildPracticeReportPdf(rows, generatedAt) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595, M = 40, red = [220, 40, 40], dark = [17, 24, 39], mut = [107, 114, 128];
  let y = 0;
  const band = () => { doc.setFillColor(...red); doc.rect(0, 0, W, 6, "F"); };
  const newPage = () => { doc.addPage(); band(); y = 50; };
  const need = (h) => { if (y + h > 800) newPage(); };
  const heading = (t) => {
    need(40); y += 10;
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...red); doc.text(t, M, y);
    y += 6; doc.setDrawColor(229, 231, 235); doc.line(M, y, W - M, y); y += 16;
  };
  const table = (cols, data, widths) => {
    const head = () => {
      doc.setFillColor(249, 250, 251); doc.rect(M, y - 10, W - 2 * M, 18, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...mut);
      let x = M + 4; cols.forEach((c, i) => { doc.text(c, x, y + 2); x += widths[i]; });
      y += 16; doc.setFont("helvetica", "normal");
    };
    need(40); head();
    data.forEach((r) => {
      doc.setFontSize(8.5);
      const cells = r.map((c, i) => doc.splitTextToSize(String(c ?? ""), widths[i] - 8));
      const h = Math.max(...cells.map((c) => c.length)) * 11 + 6;
      if (y + h > 800) { newPage(); head(); }
      doc.setTextColor(...dark);
      let x = M + 4; cells.forEach((c, i) => { doc.text(c, x, y); x += widths[i]; });
      y += h - 4; doc.setDrawColor(243, 244, 246); doc.line(M, y - 6, W - M, y - 6); y += 4;
    });
    y += 6;
  };

  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  band();
  doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.setTextColor(...dark);
  doc.text("Practice Report", M, 70);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...mut);
  doc.text(`Credentialing Tracker  |  Up to ${generatedAt.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}`, M, 90);
  y = 115;

  heading("1. Applications per practice");
  table(["Practice", "Total", "Submitted", "Approved", "Pending", "Panel closed"],
    [...rows.map((r) => [r.name, r.total, r.submitted, r.approved, r.pending, r.panelClosed]), ["All practices", sum("total"), sum("submitted"), sum("approved"), sum("pending"), sum("panelClosed")]],
    [175, 60, 65, 60, 55, 100]);

  heading("2. Why applications are pending, by practice");
  table(["Practice", "Pending", "Reasons"],
    rows.filter((r) => r.pending).map((r) => [r.name, r.pending, r.reasons.map(([reason, n]) => `${reason} (${n})`).join("; ")]),
    [150, 55, 310]);

  heading("3. Every pending application");
  table(["Practice", "Provider", "Payer", "State", "Reason"],
    rows.flatMap((r) => r.pendingApps.map((a) => [r.name, a.provider, a.payer, a.state, a.note ? `${a.reason}: ${a.note.slice(0, 120)}` : a.reason])),
    [90, 90, 90, 35, 210]);

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(...mut);
    doc.text(`Page ${i} of ${pages}`, W - M, 825, { align: "right" });
    doc.text("Credentialing Tracker  |  Confidential", M, 825);
  }
  doc.save(`Practice-Report-${generatedAt.toISOString().slice(0, 10)}.pdf`);
}