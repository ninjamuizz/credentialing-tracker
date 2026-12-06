import { xlsxGrids } from "@/lib/xlsx-grid.server";
import { readWorkbookBytes } from "@/lib/credentialing-file.server";
import { providerKey, sheetKey, sheetText } from "@/lib/credentialing-sheet";
import { encryptPortalSecret } from "@/lib/tracker.server";
import { portalLink } from "@/lib/portal-links";

const blank = (value) => !sheetText(value) || /^n\/?a$/i.test(sheetText(value));

function findProvider(providers, name) {
  const target = providerKey(name);
  if (target.length < 3) return null;
  const exact = providers.filter((item) => providerKey(item.full_name) === target);
  if (exact.length === 1) return exact[0];
  const partial = providers.filter((item) => providerKey(item.full_name).startsWith(target));
  return partial.length === 1 ? partial[0] : null;
}

function onlyProviderOfPractice(practices, providers, groupName) {
  const practice = practices.filter((item) => sheetKey(item.name) === sheetKey(groupName));
  if (practice.length !== 1) return null;
  const staff = providers.filter((item) => item.practice_id === practice[0].id);
  return staff.length === 1 ? staff[0] : null;
}

function readLoginRows(bytes) {
  for (const { rows } of xlsxGrids(bytes.buffer)) {
    const header = rows.findIndex((row, index) => index < 10 && row.some((cell) => sheetKey(cell) === "username"));
    if (header < 1) continue;
    const keys = rows[header].map(sheetKey);
    const portals = keys.flatMap((cell, index) => (cell === "username" ? [{ index, name: sheetText(rows[header - 1][index]) }] : [])).filter((p) => p.name);
    const group = keys.indexOf("groupname"), provider = keys.indexOf("providername");
    return rows.slice(header + 1).map((cells) => ({
      group: sheetText(cells[group]),
      provider: sheetText(cells[provider]),
      logins: portals.map((p) => ({ portal: p.name, username: sheetText(cells[p.index]), password: sheetText(cells[p.index + 1]) }))
        .filter((login) => !(blank(login.username) && blank(login.password))),
    }));
  }
  throw new Error("No sheet with Username / Password columns was found.");
}

export async function importPortalLogins({ client, user, fileUrl }) {
  if (!(user.role === "admin" || user.app_role === "manager")) return { ok: false, error: "Only managers can import portal logins." };
  if (!(await encryptPortalSecret("check"))) return { ok: false, error: "Portal vault key is not configured yet (PORTAL_VAULT_KEY)." };
  const rows = readLoginRows(await readWorkbookBytes(client, fileUrl));
  const [providerPage, practicePage, existingPage] = await Promise.all([
    client.entities.Provider.list({ limit: 500 }), client.entities.Practice.list({ limit: 500 }), client.entities.PortalCredential.list({ limit: 500 }),
  ]);
  const providers = providerPage.items, practices = practicePage.items, existing = existingPage.items;
  const counts = { created: 0, updated: 0 }, unmatched = [];
  for (const row of rows) {
    if (!row.logins.length) continue;
    const direct = findProvider(providers, row.group) || findProvider(providers, row.provider);
    const provider = direct || onlyProviderOfPractice(practices, providers, row.group);
    if (!provider) { unmatched.push([row.group, row.provider].filter(Boolean).join(" / ")); continue; }
    const practice = practices.find((item) => item.id === provider.practice_id);
    const label = row.group.match(/\(([A-Z]{2})\)\s*$/)?.[1] || (direct ? "" : row.provider);
    const state = label || practice?.state || provider.states?.[0] || "";
    for (const login of row.logins) {
      const secret = blank(login.password) ? {} : await encryptPortalSecret(login.password);
      const record = {
        practice_id: provider.practice_id || "", provider_id: provider.id, portal: login.portal, label,
        username: blank(login.username) ? "(not provided)" : login.username, ...secret,
        portal_url: portalLink(login.portal, state), updated_by: user.email,
      };
      const match = existing.find((item) => item.provider_id === provider.id && sheetKey(item.portal) === sheetKey(login.portal) && (item.label || "") === label);
      if (match) { await client.entities.PortalCredential.update(match.id, record); counts.updated++; }
      else { existing.push(await client.entities.PortalCredential.create(record)); counts.created++; }
    }
  }
  await client.entities.AuditLog.create({
    actor: user.full_name || user.email, actor_email: user.email, action: "import", entity: "PortalCredential",
    summary: `Imported portal logins: ${counts.created} added, ${counts.updated} updated`,
  });
  return { ok: true, counts, unmatched };
}