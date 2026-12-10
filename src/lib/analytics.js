// Dashboard analytics: blockers read from remarks, journey (past / now / forecast), practice and payer breakdowns.
const DAY = 86400000;
const OPEN = ["not_started", "submitted", "in_process", "pending"];
const CLOSED = ["panel_closed", "out_of_state", "denied", "withdrawn", "suspended"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const OWNER_COLORS = { "Our team": "#DC2626", "Provider / client": "#EA580C", Dependency: "#7C3AED", Payer: "#2563EB" };

export const BLOCKERS = [
  { key: "medicaid", label: "Waiting on Medicaid approval", owner: "Dependency", test: /medicaid (approval|id|first|enrol|number)|waiting for (the )?medicaid|participating\s+with\s+medicaid|enroll with medicaid|medicaid managed care/i },
  { key: "medicare", label: "Waiting on Medicare / PTAN", owner: "Dependency", test: /medicare (approval|first|id|number)|ptan|waiting for (the )?medicare/i },
  { key: "portal", label: "Portal logins needed", owner: "Provider / client", test: /portal|login|availity|navinet|credentials for/i },
  { key: "client", label: "Client confirmation / on hold", owner: "Provider / client", test: /confirmation from|on hold|\bhold\b|waiting (on|for) (the )?(client|provider)/i },
  { key: "eligibility", label: "Group / specialty eligibility issue", owner: "Our team", test: /five providers|at least \w+ providers|specialty (is )?(not|isn't)|not available in (the )?dropdown|have to submit the request with/i },
  { key: "docs", label: "Documents or info requested", owner: "Our team", test: /deficien|documents? (are |is )?required|\brequired\b|need(s|ed)? to submit|onboarding form|waiting for information|\bpli\b|\bw-?9\b|\bloi\b|letter of interest|\beft\b|voided check|bank letter|background screening|caqh|re-?attest|malpractice|\bcoi\b|missing/i },
  { key: "contract", label: "Contract to sign / return", owner: "Our team", test: /contract (sent|received|pending|to sign|needs)|agreement (sent|pending|received)|need(s)? to sign|sign and return/i },
  { key: "closed", label: "Panel closed / out of network", owner: "Payer", test: /panel (is )?closed|closed panel|panel (is )?full|panel reopens?|not accepting|network (is )?closed|out of network|\boon\b|closed to new providers|not taking new providers|not enrolling|not credentialing|no openings/i },
  { key: "review", label: "In payer review", owner: "Payer", test: /submitted|in process|under process|under review|processing|tracking id|request id|reference|email sent to the payer|request has been received|assigned out/i },
];
const NO_NOTES = { key: "none", label: "No remarks logged", owner: "Our team" };

const parseISO = (value) => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};
const lastDatedEntry = (text) => {
  const matches = [...String(text || "").matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)];
  const last = matches.at(-1);
  return last ? Date.UTC(+last[3], +last[1] - 1, +last[2]) : null;
};
const monthKey = (time) => {
  const d = new Date(time);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const latestNotes = (app) => {
  const lines = String(app.followup_remarks || "").split("\n").map((line) => line.trim()).filter(Boolean);
  return `${app.remarks || ""} ${app.pending_reason || ""} ${app.pending_note || ""} ${lines.slice(-2).join(" ")}`;
};

export function classifyBlocker(app) {
  if (app.blocker) return app.blocker;
  const text = latestNotes(app);
  if (!text.trim()) return NO_NOTES;
  return BLOCKERS.find((rule) => rule.test.test(text)) || { key: "other", label: "Other (see remarks)", owner: "Our team" };
}

export const isOpen = (app) => OPEN.includes(app.status);
export const ageDays = (app) => {
  const start = parseISO(app.submitted_date) ?? parseISO(app.created_date);
  return start ? Math.max(0, Math.floor((Date.now() - start) / DAY)) : 0;
};

export function approvalTime(app) {
  if (app.approved_at) return app.approved_at;
  return parseISO(app.effective_date) ?? parseISO(app.last_followup_date) ?? lastDatedEntry(app.followup_remarks)
    ?? (parseISO(app.submitted_date) ? parseISO(app.submitted_date) + 60 * DAY : parseISO(app.updated_date));
}

function turnaroundModel(apps) {
  const byPayer = {};
  const all = [];
  apps.filter((app) => app.status === "approved").forEach((app) => {
    const start = parseISO(app.submitted_date);
    const end = approvalTime(app);
    if (!start || !end || end <= start) return;
    const days = (end - start) / DAY;
    all.push(days);
    (byPayer[app.payer_name] ||= []).push(days);
  });
  const avg = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
  return { overall: all.length ? Math.round(avg(all)) : 90, payer: (name) => (byPayer[name] ? Math.round(avg(byPayer[name])) : null) };
}

export function expectedTime(app, model) {
  const explicit = parseISO(app.expected_decision_date);
  if (explicit) return explicit;
  const start = parseISO(app.submitted_date);
  if (!start) return null;
  const stated = parseInt(String(app.turnaround_time || "").match(/\d+/)?.[0] || app.payer_stated_processing_days || "", 10);
  return start + (stated || model.payer(app.payer_name) || model.overall) * DAY;
}

/** Monthly series: 6 months back, 3 months forecast. Forecast only counts applications sitting in payer review. */
export function journey(apps) {
  const model = turnaroundModel(apps);
  const now = new Date();
  const months = [];
  for (let offset = -5; offset <= 3; offset += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
    months.push({ key: monthKey(d.getTime()), label: `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`, future: offset > 0, submitted: 0, approved: 0, projected: 0 });
  }
  const index = Object.fromEntries(months.map((m, i) => [m.key, i]));
  const firstKey = months[0].key;
  let approvedBefore = 0;
  apps.forEach((app) => {
    const sub = parseISO(app.submitted_date);
    if (sub && index[monthKey(sub)] !== undefined) months[index[monthKey(sub)]].submitted += 1;
    if (app.status === "approved") {
      const key = monthKey(approvalTime(app));
      if (index[key] !== undefined) months[index[key]].approved += 1;
      else if (key < firstKey) approvedBefore += 1;
    }
  });
  let overdue = 0;
  const reviewApps = apps.filter((app) => isOpen(app) && classifyBlocker(app).key === "review");
  reviewApps.forEach((app) => {
    const expected = expectedTime(app, model);
    if (!expected) return;
    if (expected < Date.now()) return void (overdue += 1);
    const key = monthKey(expected);
    if (index[key] !== undefined && months[index[key]].future) months[index[key]].projected += 1;
    else if (key === months[5].key) months[6].projected += 1;
  });
  let running = approvedBefore;
  months.forEach((m) => {
    running += m.future ? m.projected : m.approved;
    m.cumulative = running;
    m.actualLine = m.future ? null : running;
    m.forecastLine = m.future || months[months.indexOf(m) + 1]?.future ? running : null;
    if (m.future) { m.submitted = null; m.approved = null; }
  });
  const projectedTotal = months.filter((m) => m.future).reduce((sum, m) => sum + m.projected, 0);
  return { months, overdue, projectedTotal, avgTurnaround: model.overall, reviewCount: reviewApps.length };
}

export function snapshot(apps, daysAgo = 90) {
  const cutoff = Date.now() - daysAgo * DAY;
  const thenApproved = apps.filter((app) => app.status === "approved" && approvalTime(app) <= cutoff).length;
  const thenSubmitted = apps.filter((app) => (parseISO(app.submitted_date) ?? Infinity) <= cutoff).length;
  return {
    then: { approved: thenApproved, pipeline: Math.max(0, thenSubmitted - thenApproved) },
    now: { approved: apps.filter((app) => app.status === "approved").length, pipeline: apps.filter(isOpen).length },
  };
}

export function blockerBreakdown(apps) {
  const map = {};
  apps.filter(isOpen).forEach((app) => {
    const blocker = classifyBlocker(app);
    const row = (map[blocker.key] ||= { name: blocker.label, owner: blocker.owner, value: 0, color: OWNER_COLORS[blocker.owner], days: 0 });
    row.value += 1;
    row.days += ageDays(app);
  });
  return Object.values(map).map((row) => ({ ...row, avgAge: Math.round(row.days / row.value) })).sort((a, b) => b.value - a.value);
}

const bucketOf = (status) => (status === "approved" ? "approved" : ["submitted", "in_process"].includes(status) ? "review" : status === "pending" ? "pending" : status === "not_started" ? "notStarted" : "closed");

export function groupBreakdown(apps, keyOf, nameOf) {
  const map = {};
  apps.forEach((app) => {
    const key = keyOf(app);
    if (!key) return;
    const row = (map[key] ||= { key, name: nameOf(key), approved: 0, review: 0, pending: 0, notStarted: 0, closed: 0, total: 0, blockers: {} });
    row[bucketOf(app.status)] += 1;
    row.total += 1;
    if (isOpen(app)) {
      const label = classifyBlocker(app).label;
      if (label !== "In payer review") row.blockers[label] = (row.blockers[label] || 0) + 1;
    }
  });
  return Object.values(map)
    .map((row) => {
      const top = Object.entries(row.blockers).sort((a, b) => b[1] - a[1])[0];
      const decided = row.total - row.closed;
      return { ...row, approvalRate: decided ? Math.round((row.approved / decided) * 100) : 0, topBlocker: top ? `${top[0]} (${top[1]})` : "" };
    })
    .sort((a, b) => b.total - a.total);
}

const AGE_BUCKETS = [
  { name: "Not submitted", color: "#94A3B8" },
  { name: "0-30 days", color: "#FCA5A5" },
  { name: "31-60 days", color: "#F87171" },
  { name: "61-90 days", color: "#EF4444" },
  { name: "91-120 days", color: "#DC2626" },
  { name: "120+ days", color: "#991B1B" },
];
export function agingDistribution(apps) {
  const rows = AGE_BUCKETS.map((bucket) => ({ ...bucket, value: 0 }));
  apps.filter(isOpen).forEach((app) => {
    const days = ageDays(app);
    const slot = !app.submitted_date ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : days <= 120 ? 4 : 5;
    rows[slot].value += 1;
  });
  return rows;
}

/** Applications we (or the client) can unblock, oldest provider work first. */
export function fixPriorities(apps) {
  return apps
    .filter(isOpen)
    .map((app) => ({ app, blocker: classifyBlocker(app), age: ageDays(app) }))
    .filter((row) => row.blocker.owner !== "Payer")
    .sort((a, b) => b.age - a.age);
}