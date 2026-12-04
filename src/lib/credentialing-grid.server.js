import { GRID_SCHEMA, providerKey, sheetKey, sheetText, sheetStatus, sheetDate, sheetLine, sheetEvents } from "@/lib/credentialing-sheet";
import { syncSheetFollowups } from "@/lib/sheet-followups.server";

export async function importCredentialingGrid({ client, user, fileUrl, practiceId }) {
  const fail = (error) => ({ ok: false, error, changes: [] });
  const extracted = await client.integrations.Core.ExtractDataFromUploadedFile({ file_url: fileUrl, json_schema: GRID_SCHEMA });
  if (extracted.status !== "success") return fail(extracted.details || "The sheet could not be read.");
  const output = extracted.output;
  const rows = Array.isArray(output) ? output : output?.rows || (output?.payer ? [output] : []);
  if (!rows.length || rows.length > 500) return fail("Upload a payer-level sheet with 1 to 500 rows, not summary counts.");
  const invalid = rows.findIndex((row) => !sheetText(row.provider_name) || !sheetText(row.payer) || sheetStatus(row.status) === null || sheetText(row.remarks).length > 20000 || sheetText(row.followup_date_remarks).length > 20000);
  if (invalid >= 0) return fail(`Row ${invalid + 1} needs a provider, payer, recognized status and remarks under 20,000 characters. Nothing was imported.`);
  const providerPage = await client.entities.Provider.list({ limit: 500 });
  const providers = providerPage.items;
  if (providerPage.has_more) return fail("Select an existing practice and narrow the provider sheet before importing.");
  const names = [...new Set(rows.map((row) => providerKey(row.provider_name)))];
  const matched = names.map((key) => providers.filter((provider) => providerKey(provider.full_name) === key && (!practiceId || provider.practice_id === practiceId)));
  if (matched.some((matches) => matches.length !== 1)) return fail("A provider could not be matched uniquely in this practice. Check the practice and provider names; no records were changed.");
  const scopes = [...new Set(matched.map(([provider]) => provider.practice_id))];
  if (scopes.length !== 1 || !scopes[0]) return fail("All rows must belong to one existing practice. Select the practice explicitly.");
  const practice = await client.entities.Practice.get(scopes[0]);
  const selectedProviders = matched.map(([provider]) => provider);
  const providerIds = selectedProviders.map((provider) => provider.id);
  const query = { provider_id: { $in: providerIds } };
  const [appPage, targetPage, followupPage, payerPage] = await Promise.all([
    client.entities.Application.filter(query, { limit: 500 }), client.entities.ProviderPayerTarget.filter(query, { limit: 500 }),
    client.entities.Followup.filter(query, { limit: 500 }), client.entities.Payer.list({ limit: 500 }),
  ]);
  if ([appPage, targetPage, followupPage, payerPage].some((page) => page.has_more)) return fail("This practice exceeds the import batch size. Split the sheet by provider.");
  const apps = appPage.items, targets = targetPage.items, followups = followupPage.items, payers = payerPage.items;
  const changes = [], counts = { createdProviders: 0, createdApplications: 0, updatedApplications: 0, createdFollowups: 0, rows: rows.length, skipped: 0 };
  for (const row of rows) {
    const provider = selectedProviders.find((item) => providerKey(item.full_name) === providerKey(row.provider_name));
    const payerName = sheetText(row.payer), status = sheetStatus(row.status);
    const state = sheetText(row.state) || practice.state || (provider.states?.length === 1 ? provider.states[0] : "");
    const candidates = apps.filter((app) => app.provider_id === provider.id && sheetKey(app.payer_name) === sheetKey(payerName));
    const existing = candidates.find((app) => (app.state || "") === state) || (candidates.length === 1 && !candidates[0].state ? candidates[0] : null);
    let payer = payers.find((item) => sheetKey(item.name) === sheetKey(payerName));
    if (!payer) { payer = await client.entities.Payer.create({ name: payerName, type: sheetLine(payerName), states: state ? [state] : [], active: true }); payers.push(payer); }
    const dates = sheetEvents(row.followup_date_remarks).map((entry) => entry.date).filter(Boolean).sort();
    const patch = {
      provider_id: provider.id, payer_id: payer.id, payer_name: payerName, state, line_of_business: sheetLine(payerName), status,
      sheet_status: sheetText(row.status), sheet_submission_date: sheetText(row.submission_date), submitted_date: sheetDate(row.submission_date),
      turnaround_time: sheetText(row.turnaround_time), payer_stated_processing_days: Number(sheetText(row.turnaround_time).match(/\d+/)?.[0]) || null,
      remarks: sheetText(row.remarks), followup_remarks: sheetText(row.followup_date_remarks), source_file_uri: fileUrl,
      source_row_key: `${provider.id}|${sheetKey(payerName)}|${state}`, sheet_synced_at: new Date().toISOString(),
      last_followup_date: dates.at(-1) || existing?.last_followup_date || "", next_followup_date: sheetDate(row.next_followup_date) || existing?.next_followup_date || "",
    };
    let app;
    const fromStatus = existing?.status || "";
    if (existing) { app = await client.entities.Application.update(existing.id, patch); Object.assign(existing, app); counts.updatedApplications++; }
    else { app = await client.entities.Application.create({ ...patch, assigned_rep: provider.assigned_rep || "" }); apps.push(app); counts.createdApplications++; }
    if (!existing || fromStatus !== status) await client.entities.StatusHistory.create({ application_id: app.id, from_status: fromStatus, to_status: status, reason: "Manual credentialing sheet synchronization", changed_by: user.full_name || user.email, date: new Date().toISOString() });
    if (!targets.some((target) => target.provider_id === provider.id && sheetKey(target.payer_name) === sheetKey(payerName) && (target.state || "") === state)) {
      const target = await client.entities.ProviderPayerTarget.create({ provider_id: provider.id, payer_id: payer.id, payer_name: payerName, state, line_of_business: sheetLine(payerName), source: "import" }); targets.push(target);
    }
    counts.createdFollowups += await syncSheetFollowups(client, app, row, followups, user);
    changes.push({ type: existing ? "application_updated" : "application_created", detail: `${provider.full_name} · ${payerName} · ${sheetText(row.status) || "Not started"}` });
  }
  await client.entities.AuditLog.create({ actor: user.full_name || user.email, actor_email: user.email, action: "import", entity: "Application", entity_id: practice.id, summary: `Synchronized ${rows.length} payer rows for ${practice.name}: ${counts.createdApplications} created, ${counts.updatedApplications} updated, ${counts.createdFollowups} follow-up events.` });
  return { ok: true, changes, counts, practice: { id: practice.id, name: practice.name } };
}