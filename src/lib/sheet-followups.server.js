import { sheetEvents } from "@/lib/credentialing-sheet";

export async function syncSheetFollowups(client, app, row, existing, user) {
  const entries = sheetEvents(row.followup_date_remarks);
  const keys = new Set(existing.map((entry) => entry.source_key).filter(Boolean));
  const additions = [];
  for (const entry of entries) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${app.id}|${entry.date}|${entry.summary}`));
    const source_key = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (keys.has(source_key) || existing.some((old) => old.application_id === app.id && old.summary === entry.summary && (old.date || "") === entry.date)) continue;
    keys.add(source_key);
    additions.push({ application_id: app.id, provider_id: app.provider_id, ...entry, source_key, author: `Sheet import by ${user.full_name || user.email}` });
  }
  if (additions.length) await client.entities.Followup.bulkCreate(additions);
  existing.push(...additions);
  return additions.length;
}