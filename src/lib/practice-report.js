import { pendingReason } from "@/lib/status-report-pdf";
import { classifyBlocker } from "@/lib/analytics";

// In process means submitted and under payer review, so it counts as submitted.
const SUBMITTED = ["submitted", "in_process"];
const noteOf = (app) => (app.pending_note || app.remarks || app.followup_remarks || "").replace(/\s+/g, " ").trim();

// One row per practice: totals, how many were submitted, and why the pending ones are pending.
export function buildPracticeReport({ applications, providers, practices }) {
  const providerById = Object.fromEntries(providers.map((p) => [p.id, p]));
  const rows = practices.map((practice) => ({ id: practice.id, name: practice.name, total: 0, submitted: 0, approved: 0, pending: 0, panelClosed: 0, closedByNote: 0, reasons: {}, pendingApps: [] }));
  const none = { id: "none", name: "No practice", total: 0, submitted: 0, approved: 0, pending: 0, panelClosed: 0, closedByNote: 0, reasons: {}, pendingApps: [] };
  const byId = Object.fromEntries(rows.map((row) => [row.id, row]));

  applications.forEach((app) => {
    const provider = providerById[app.provider_id];
    const row = byId[provider?.practice_id] || none;
    row.total += 1;
    if (SUBMITTED.includes(app.status)) row.submitted += 1;
    if (app.status === "approved") row.approved += 1;
    const closedNote = app.status === "pending" && classifyBlocker(app).key === "closed";
    if (app.status === "panel_closed" || closedNote) row.panelClosed += 1;
    if (closedNote) row.closedByNote += 1;
    if (app.status !== "pending" || closedNote) return;
    const note = noteOf(app);
    const reason = pendingReason(note);
    row.pending += 1;
    row.reasons[reason] = (row.reasons[reason] || 0) + 1;
    row.pendingApps.push({ provider: provider?.full_name || "Unknown provider", payer: app.payer_name, state: app.state || "Not set", reason, note });
  });

  const all = none.total ? [...rows, none] : rows;
  return all
    .map((row) => ({ ...row, reasons: Object.entries(row.reasons).sort((a, b) => b[1] - a[1]) }))
    .sort((a, b) => b.total - a.total);
}