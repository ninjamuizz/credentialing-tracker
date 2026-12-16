import { buildPracticeReport } from "@/lib/practice-report";

// Every pending application with provider, practice, payer and why it is pending.
export function buildPendingReport({ applications, providers, practices }) {
  return buildPracticeReport({ applications, providers, practices })
    .flatMap((row) => row.pendingApps.map((app) => ({ ...app, practice: row.name })))
    .sort((a, b) => a.practice.localeCompare(b.practice) || a.provider.localeCompare(b.provider));
}

const COLUMNS = [["provider", "Provider"], ["practice", "Practice"], ["payer", "Payer"], ["state", "State"], ["reason", "Pending reason"], ["note", "Pending note"]];

export function downloadPendingCsv(rows, at) {
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [COLUMNS.map(([, label]) => cell(label)).join(","), ...rows.map((row) => COLUMNS.map(([key]) => cell(row[key])).join(","))].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `Pending-Report-${at.toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}