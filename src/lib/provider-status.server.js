import { isStaff } from "@/lib/auth-middleware";

const APP_FIELDS = [
  "id", "payer_name", "state", "line_of_business", "status", "pending_reason", "pending_note",
  "submitted_date", "expected_decision_date", "last_followup_date", "next_followup_date",
  "effective_date", "reference_number", "panel_closed_note", "recheck_date",
];

const pick = (record, fields) =>
  Object.fromEntries(fields.filter((f) => record[f] != null && record[f] !== "").map((f) => [f, record[f]]));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Providers see only the provider record whose email matches their login.
// Team members (admin, manager, rep) may look up any provider by name or NPI.
async function findProviders(client, user, providerQuery) {
  const term = providerQuery?.trim();
  if (isStaff(user) && term) {
    return client.entities.Provider.filter(
      { $or: [{ npi: term }, { full_name: { $regex: escapeRegex(term) } }] },
      "full_name",
      5,
    );
  }
  if (!user.email) return [];
  return client.entities.Provider.filter({ email: { $regex: `^${escapeRegex(user.email)}$` } }, "full_name", 5);
}

export async function getProviderApplicationStatus({ client, user, providerQuery, payer }) {
  const providers = await findProviders(client, user, providerQuery);
  if (!providers.length) {
    return {
      found: false,
      message: isStaff(user)
        ? "No provider matched. Ask for the provider's full name or NPI."
        : "No provider profile is linked to this login email. Ask your credentialing team to add this email to your provider profile.",
    };
  }
  if (providers.length > 1) {
    return { found: false, message: "Several providers matched. Ask which one.", matches: providers.map((p) => p.full_name) };
  }

  const provider = providers[0];
  const query = { provider_id: provider.id };
  if (payer?.trim()) query.payer_name = { $regex: escapeRegex(payer.trim()) };
  const apps = await client.entities.Application.filter(query, "payer_name", 200);

  const byStatus = {};
  for (const app of apps) byStatus[app.status || "not_started"] = (byStatus[app.status || "not_started"] || 0) + 1;

  const appIds = apps.map((a) => a.id);
  const history = appIds.length
    ? await client.entities.StatusHistory.filter({ application_id: { $in: appIds } }, "-created_date", 20)
    : [];
  const payerById = Object.fromEntries(apps.map((a) => [a.id, a.payer_name]));

  return {
    found: true,
    provider: { name: provider.full_name, credentials: provider.credentials, npi: provider.npi },
    total_applications: apps.length,
    count_by_status: byStatus,
    applications: apps.map((a) => pick(a, APP_FIELDS)),
    recent_status_changes: history.map((h) => ({
      payer: payerById[h.application_id] || "Unknown payer",
      from_status: h.from_status,
      to_status: h.to_status,
      reason: h.reason,
      changed_by: h.changed_by,
      date: h.date || h.created_date,
    })),
  };
}