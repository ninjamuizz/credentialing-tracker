const LABELS = {
  approved: "Approved",
  in_process: "In process",
  pending: "Pending",
  submitted: "Submitted",
  panel_closed: "Panel closed",
  not_started: "Not started",
  out_of_state: "Out of state",
  denied: "Denied",
  withdrawn: "Withdrawn",
  suspended: "Suspended",
};

const noteOf = (app) => (app.pending_note || app.remarks || app.followup_remarks || "").replace(/\s+/g, " ").trim();

export function pendingReason(text) {
  const t = (text || "").toLowerCase();
  if (!t) return "No reason written";
  if (/medicaid id|medicare id|medicaid approval|medicare approval|medicaid first|enroll with med|medicaid managed|medicare and medicaid/.test(t)) return "Waiting on Medicare/Medicaid first";
  if (/login|portal|availity/.test(t)) return "Waiting for portal logins";
  if (/confirm|on hold|loi|w9|w-9|doo|form|document|cv|license/.test(t)) return "Waiting on provider info/documents";
  if (/email sent|follow|contact|called|rep /.test(t)) return "Waiting on payer reply";
  if (/submitted|in process|processing|under review/.test(t)) return "Submitted, under payer review";
  if (/panel|closed|specialty not|not accept|five providers|group/.test(t)) return "Payer restriction";
  return "Other";
}

function tally(apps, keyOf) {
  const rows = {};
  apps.forEach((app) => {
    const key = keyOf(app);
    const row = (rows[key] = rows[key] || { total: 0, approved: 0, in_process: 0, pending: 0, other: 0 });
    row.total += 1;
    if (["approved", "in_process", "pending"].includes(app.status)) row[app.status] += 1;
    else row.other += 1;
  });
  return Object.entries(rows);
}

export async function buildStatusReportPdf({ applications, providers, practices }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595, M = 40, red = [220, 40, 40], dark = [17, 24, 39], mut = [107, 114, 128];
  const providerById = Object.fromEntries(providers.map((p) => [p.id, p]));
  const practiceById = Object.fromEntries(practices.map((p) => [p.id, p.name]));
  const providerName = (app) => providerById[app.provider_id]?.full_name || "Unknown provider";
  const count = (s) => applications.filter((a) => a.status === s).length;
  let y = 0;

  const band = () => { doc.setFillColor(...red); doc.rect(0, 0, W, 6, "F"); };
  const newPage = () => { doc.addPage(); band(); y = 50; };
  const need = (h) => { if (y + h > 800) newPage(); };
  const heading = (t) => {
    need(40); y += 10;
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...red); doc.text(t, M, y);
    y += 6; doc.setDrawColor(229, 231, 235); doc.line(M, y, W - M, y); y += 16;
  };
  const table = (cols, rows, widths) => {
    const head = () => {
      doc.setFillColor(249, 250, 251); doc.rect(M, y - 10, W - 2 * M, 18, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...mut);
      let x = M + 4; cols.forEach((c, i) => { doc.text(c, x, y + 2); x += widths[i]; });
      y += 16; doc.setFont("helvetica", "normal");
    };
    need(40); head();
    rows.forEach((r) => {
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

  band();
  doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.setTextColor(...dark);
  doc.text("Application Status Report", M, 70);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...mut);
  doc.text(`Credentialing Tracker  |  Generated ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`, M, 90);
  [["Total", applications.length], ["Approved", count("approved")], ["In process", count("in_process")], ["Pending", count("pending")]].forEach(([l, v], i) => {
    const x = M + i * 130;
    doc.setDrawColor(229, 231, 235); doc.roundedRect(x, 110, 120, 60, 6, 6, "S");
    doc.setFontSize(9); doc.setTextColor(...mut); doc.text(l, x + 10, 128);
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...(l === "Pending" ? red : dark));
    doc.text(String(v), x + 10, 158); doc.setFont("helvetica", "normal");
  });
  y = 195; doc.setFontSize(9.5); doc.setTextColor(...dark);
  const pct = (n) => (applications.length ? Math.round((n / applications.length) * 100) : 0);
  doc.text(doc.splitTextToSize(`${applications.length} applications across ${providers.length} providers and ${practices.length} practices. ${count("approved")} are done (${pct(count("approved"))}%), ${count("in_process")} are with the payer, and ${count("pending")} are pending and need action.`, W - 2 * M), M, y);
  y += 30;

  heading("1. Status overview");
  table(["Status", "Count", "Share"], Object.keys(LABELS).filter(count).map((s) => [LABELS[s], count(s), `${pct(count(s))}%`]), [260, 120, 135]);

  const pending = applications.filter((a) => a.status === "pending");
  const groups = {};
  pending.forEach((a) => { const c = pendingReason(noteOf(a)); (groups[c] = groups[c] || []).push(a); });
  heading("2. Why applications are pending");
  table(["Reason", "Count", "Examples"], Object.entries(groups).sort((a, b) => b[1].length - a[1].length)
    .map(([k, v]) => [k, v.length, v.slice(0, 3).map((a) => `${providerName(a)}: ${a.payer_name}`).join("; ")]), [170, 50, 295]);

  const inProcess = {};
  applications.filter((a) => a.status === "in_process").forEach((a) => { const c = pendingReason(noteOf(a)); inProcess[c] = (inProcess[c] || 0) + 1; });
  heading("3. In process breakdown");
  table(["Reason", "Count"], Object.entries(inProcess).sort((a, b) => b[1] - a[1]), [400, 115]);

  const tallyCols = ["Name", "Total", "Approved", "In process", "Pending", "Other"];
  const tallyWidths = [215, 60, 60, 60, 60, 60];
  const tallyRows = (entries) => entries.map(([n, r]) => [n, r.total, r.approved, r.in_process, r.pending, r.other]);
  heading("4. By practice");
  table(tallyCols, tallyRows(tally(applications, (a) => practiceById[providerById[a.provider_id]?.practice_id] || "No practice").sort((a, b) => b[1].total - a[1].total)), tallyWidths);
  heading("5. By provider");
  table(tallyCols, tallyRows(tally(applications, providerName).sort((a, b) => b[1].pending - a[1].pending)), tallyWidths);

  heading("6. Panel closed, not started and out of state");
  table(["Provider", "Payer", "Status", "Note"], applications.filter((a) => ["panel_closed", "not_started", "out_of_state"].includes(a.status))
    .map((a) => [providerName(a), a.payer_name, LABELS[a.status], noteOf(a).slice(0, 140) || "No note"]), [120, 120, 75, 200]);

  heading("7. Key actions");
  const open = applications.filter((a) => ["pending", "in_process", "submitted"].includes(a.status));
  [
    `Medicare/Medicaid approval or ID is blocking ${groups["Waiting on Medicare/Medicaid first"]?.length || 0} pending applications.`,
    `${groups["No reason written"]?.length || 0} pending applications have no reason recorded.`,
    `${groups["Waiting for portal logins"]?.length || 0} are waiting only on portal logins.`,
    `${open.filter((a) => !a.next_followup_date).length} open applications have no next follow-up date set.`,
    `${applications.filter((a) => a.assigned_rep_emails?.length).length} application(s) have a rep assigned.`,
  ].forEach((t, i) => {
    doc.setFontSize(9.5); doc.setTextColor(...dark);
    const lines = doc.splitTextToSize(`${i + 1}. ${t}`, W - 2 * M);
    need(lines.length * 12 + 6); doc.text(lines, M, y); y += lines.length * 12 + 6;
  });

  newPage();
  heading("Appendix: every pending application with its reason");
  table(["Provider", "Payer", "State", "Reason", "Note"], [...pending].sort((a, b) => providerName(a).localeCompare(providerName(b)))
    .map((a) => [providerName(a), a.payer_name, a.state || "Not set", pendingReason(noteOf(a)), noteOf(a).slice(0, 180) || "No note"]), [95, 100, 40, 95, 185]);

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(...mut);
    doc.text(`Page ${i} of ${pages}`, W - M, 825, { align: "right" });
    doc.text("Credentialing Tracker  |  Confidential", M, 825);
  }
  doc.save("Application-Status-Report.pdf");
}