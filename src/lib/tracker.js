const DAY = 86400000;

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function daysSince(dateISO) {
  if (!dateISO) return 0;
  const then = new Date(dateISO).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / DAY));
}

export function daysBetween(fromISO, toISO) {
  if (!fromISO || !toISO) return null;
  const from = new Date(fromISO).getTime();
  const to = new Date(toISO).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return null;
  return Math.round((to - from) / DAY);
}

export function addDays(dateISO, days) {
  const base = dateISO ? new Date(dateISO) : new Date();
  base.setDate(base.getDate() + Number(days || 0));
  return base.toISOString().slice(0, 10);
}

export function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    Number(value || 0),
  );
}

export const isOverdue = (dateISO) => Boolean(dateISO) && new Date(dateISO) < new Date(todayISO());

export const providerChecklist = (providerId, data) =>
  (data.checklistItems || []).filter((item) => item.provider_id === providerId);

export const providerPortals = (providerId, data) =>
  (data.portalRequirements || []).filter((item) => item.provider_id === providerId);

export const providerTargets = (providerId, data) =>
  (data.targets || []).filter((item) => item.provider_id === providerId);

export const providerApplications = (providerId, data) =>
  (data.applications || []).filter((item) => item.provider_id === providerId);

export const providerRequests = (providerId, data) =>
  (data.requests || []).filter((item) => item.provider_id === providerId);

/** Phase 1 readiness — always calculated from checklist and portal records. */
export function providerReadiness(providerId, data) {
  const items = providerChecklist(providerId, data);
  const portals = providerPortals(providerId, data);
  const requiredItems = items.filter((item) => (item.required_by_payers || []).length > 0);
  const missingItems = requiredItems.filter((item) => item.state === "missing");
  const missingPortals = portals.filter(
    (item) => item.state === "required_not_available" && (item.required_by_payers || []).length > 0,
  );
  const flagged = [...missingItems, ...missingPortals].map((item) => item.flagged_date).filter(Boolean).sort();
  const ready = requiredItems.length > 0 && missingItems.length === 0 && missingPortals.length === 0;
  const status = requiredItems.length === 0 ? "intake_pending" : ready ? "good_to_go" : "blocked";

  return {
    status,
    ready,
    items,
    portals,
    requiredItems,
    missingItems,
    missingPortals,
    missingCount: missingItems.length + missingPortals.length,
    missingNames: [...missingItems.map((item) => item.label), ...missingPortals.map((item) => item.portal_name)],
    availableCount: requiredItems.filter((item) => item.state === "available").length,
    daysMissing: flagged.length ? daysSince(flagged[0]) : 0,
    portalsAvailable: portals.filter((item) => item.state === "available").length,
    portalsRequired: portals.filter((item) => item.state !== "not_required").length,
  };
}

/** Readiness for one payer only — a provider can be ready for Aetna and blocked for Cigna. */
export function payerReadiness(providerId, payerName, data) {
  const items = providerChecklist(providerId, data).filter((item) =>
    (item.required_by_payers || []).includes(payerName),
  );
  const missingItems = items.filter((item) => item.state === "missing");
  const missingPortals = providerPortals(providerId, data).filter(
    (item) =>
      (item.required_by_payers || []).includes(payerName) && item.state === "required_not_available",
  );
  return {
    ready: missingItems.length === 0 && missingPortals.length === 0,
    missing: [...missingItems.map((item) => item.label), ...missingPortals.map((item) => item.portal_name)],
    items,
  };
}

/** Can this application be submitted? Returns null when clear, else the blocking message. */
export function submissionBlock(application, data) {
  const provider = (data.providers || []).find((item) => item.id === application.provider_id);
  if (!provider) return "Provider not found";
  const overall = providerReadiness(provider.id, data);
  if (overall.status === "intake_pending") return "Blocked: intake checklist not received yet";
  const perPayer = payerReadiness(provider.id, application.payer_name, data);
  if (!perPayer.ready) return `Blocked: missing ${perPayer.missing.join(", ")}`;
  return null;
}

export const OPEN_STATUSES = ["not_started", "submitted", "in_process", "pending"];
export const ACTIVE_STATUSES = ["submitted", "in_process", "pending"];

export function applicationStaleness(application) {
  if (!ACTIVE_STATUSES.includes(application.status)) return null;
  const base = application.last_worked_date || application.submitted_date;
  return base ? daysSince(base) : null;
}

export function staleTone(days) {
  if (days === null || days === undefined) return "none";
  if (days >= 10) return "red";
  if (days >= 5) return "amber";
  return "none";
}

export function expectedDecisionDate(application) {
  if (application.expected_decision_date) return application.expected_decision_date;
  if (application.submitted_date && application.payer_stated_processing_days) {
    return addDays(application.submitted_date, application.payer_stated_processing_days);
  }
  return null;
}

export function statusCounts(applications) {
  return applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthlySeries(applications, months = 6) {
  const now = new Date();
  const buckets = [];
  for (let index = months - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    buckets.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: MONTH_LABELS[date.getMonth()],
      submissions: 0,
      approvals: 0,
    });
  }
  const byKey = Object.fromEntries(buckets.map((bucket) => [bucket.key, bucket]));
  applications.forEach((app) => {
    if (app.submitted_date) {
      const key = app.submitted_date.slice(0, 7);
      if (byKey[key]) byKey[key].submissions += 1;
    }
    if (app.status === "approved") {
      const decision = (app.updated_date || app.effective_date || "").slice(0, 7);
      if (byKey[decision]) byKey[decision].approvals += 1;
    }
  });
  return buckets;
}

export function payerTurnaround(applications) {
  const groups = {};
  applications
    .filter((app) => app.status === "approved" && app.submitted_date)
    .forEach((app) => {
      const days = daysBetween(app.submitted_date, app.updated_date || app.effective_date);
      if (days === null) return;
      groups[app.payer_name] = groups[app.payer_name] || [];
      groups[app.payer_name].push(days);
    });
  return Object.entries(groups)
    .map(([name, values]) => ({
      name,
      value: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

export function approvalRateByPayer(applications) {
  const groups = {};
  applications.forEach((app) => {
    if (!["approved", "denied"].includes(app.status)) return;
    groups[app.payer_name] = groups[app.payer_name] || { approved: 0, total: 0 };
    groups[app.payer_name].total += 1;
    if (app.status === "approved") groups[app.payer_name].approved += 1;
  });
  return Object.entries(groups)
    .map(([name, group]) => ({ name, value: Math.round((group.approved / group.total) * 100) }))
    .sort((a, b) => b.value - a.value);
}

export function requestFunnel(requests) {
  const counts = { request_sent: 0, pending: 0, no_response: 0, received: 0 };
  requests.forEach((request) => {
    if (counts[request.status] !== undefined) counts[request.status] += 1;
  });
  return counts;
}

export function billingRows(applications, rate = 75) {
  const rows = {};
  applications
    .filter((app) => app.submitted_date && app.status !== "withdrawn")
    .forEach((app) => {
      const month = app.submitted_date.slice(0, 7);
      const key = `${month}|${app.payer_name}`;
      rows[key] = rows[key] || { month, payer: app.payer_name, applications: 0, amount: rate };
      rows[key].applications += 1;
    });
  return Object.values(rows).sort((a, b) => (a.month < b.month ? 1 : -1));
}

export const repsLabel = (app, empty = "Unassigned") => (app?.assigned_rep_emails || []).join(", ") || empty;

export function repProductivity(applications, months = 1) {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  const counts = {};
  applications.forEach((app) => {
    if (!app.submitted_date) return;
    if (new Date(app.submitted_date) < cutoff) return;
    (app.assigned_rep_emails || []).forEach((email) => {
      counts[email] = (counts[email] || 0) + 1;
    });
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

export function missingByCategory(checklistItems) {
  const counts = {};
  checklistItems
    .filter((item) => item.state === "missing" && (item.required_by_payers || []).length > 0)
    .forEach((item) => {
      const category = item.category || "Other";
      counts[category] = (counts[category] || 0) + 1;
    });
  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function matchesFilters(record, filters, providers) {
  if (!filters) return true;
  if (filters.state && record.state !== filters.state) return false;
  if (filters.payer && record.payer_name !== filters.payer) return false;
  if (filters.lineOfBusiness && record.line_of_business !== filters.lineOfBusiness) return false;
  if (filters.rep || filters.provider || filters.practice) {
    const provider = providers.find((item) => item.id === record.provider_id);
    if (!provider) return false;
    if (filters.rep && provider.assigned_rep !== filters.rep) return false;
    if (filters.provider && provider.id !== filters.provider) return false;
    if (filters.practice && provider.practice_id !== filters.practice) return false;
  }
  if (filters.from && record.submitted_date && record.submitted_date < filters.from) return false;
  if (filters.to && record.submitted_date && record.submitted_date > filters.to) return false;
  return true;
}

export function toCsv(columns, rows) {
  const escape = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [columns.map((col) => escape(col.header)).join(",")]
    .concat(rows.map((row) => columns.map((col) => escape(col.value(row))).join(",")))
    .join("\n");
}

export function downloadFile(filename, content, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/* Reported application portfolio — the per-provider counts captured on the CSV
   import (total / approved / pending / rejected / submitted / suspended). When a
   provider has real per-payer Application records those take over; otherwise the
   reported counts feed the dashboards so the "number of applications" charts
   reflect what was uploaded. */
export const PORTFOLIO_FIELDS = [
  { key: "app_approved", status: "approved" },
  { key: "app_pending", status: "pending" },
  { key: "app_rejected", status: "denied" },
  { key: "app_submitted", status: "submitted" },
  { key: "app_suspended", status: "suspended" },
];

export function portfolioStatusMix(providers, applications, scopeIds) {
  const hasReal = new Set(
    (applications || []).filter((a) => scopeIds.has(a.provider_id)).map((a) => a.provider_id),
  );
  const mix = {};
  (providers || []).forEach((p) => {
    if (!scopeIds.has(p.id)) return;
    if (hasReal.has(p.id)) return;
    PORTFOLIO_FIELDS.forEach(({ key, status }) => {
      const n = Number(p[key] || 0);
      if (n > 0) mix[status] = (mix[status] || 0) + n;
    });
  });
  (applications || []).forEach((a) => {
    if (!scopeIds.has(a.provider_id)) return;
    mix[a.status] = (mix[a.status] || 0) + 1;
  });
  return mix;
}

export function portfolioTotals(mix) {
  const total = Object.values(mix || {}).reduce((sum, v) => sum + v, 0);
  const open = ["not_started", "submitted", "in_process", "pending"].reduce(
    (sum, key) => sum + ((mix && mix[key]) || 0),
    0,
  );
  const awaiting = ["submitted", "in_process"].reduce(
    (sum, key) => sum + ((mix && mix[key]) || 0),
    0,
  );
  return { total, open, awaiting };
}