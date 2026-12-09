import { createServerFn } from "@tanstack/react-start";
import { requireStaff, requireUser } from "@/lib/auth-middleware";
import { approvalTime, classifyBlocker } from "@/lib/analytics";

// Chart-only fields: no remarks, notes, billing, reference numbers or rep emails.
const SAFE_FIELDS = [
  "id", "provider_id", "payer_name", "state", "line_of_business", "status", "needs_medicare_first",
  "submitted_date", "effective_date", "expected_decision_date", "last_followup_date", "next_followup_date",
  "last_worked_date", "payer_stated_processing_days", "turnaround_time", "created_date", "updated_date",
];

// Every application, reduced to chart numbers, so reps see full totals on dashboard charts.
export const listChartApplications = createServerFn({ method: "GET" })
  .middleware([requireUser, requireStaff])
  .handler(async ({ context }) => {
    const client = context.getBase44().asServiceRole;
    const rows = [];
    let cursor;
    do {
      const page = await client.entities.Application.list({ limit: 500, cursor });
      rows.push(...page.items);
      cursor = page.has_more ? page.next_cursor : null;
    } while (cursor);
    return rows.map((app) => {
      const safe = Object.fromEntries(SAFE_FIELDS.map((key) => [key, app[key] ?? null]));
      const { key, label, owner } = classifyBlocker(app);
      return { ...safe, blocker: { key, label, owner }, approved_at: approvalTime(app) };
    });
  });