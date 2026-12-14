import { checkVaultAccess } from "@/lib/tracker.server";

const FAIL_SUMMARY = "Entered a wrong portal vault key";
const WINDOW_MS = 15 * 60 * 1000;
const PER_USER_LIMIT = 5;
const GLOBAL_LIMIT = 30;

/** Checks the vault key with a lockout: 5 wrong tries per person or 30 overall in 15 minutes. */
export async function vaultGate(client, user, vaultKey) {
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const base = { action: "unlock", summary: FAIL_SUMMARY, created_date: { $gte: since } };
  const [mine, all] = await Promise.all([
    client.entities.AuditLog.count({ ...base, actor_email: user.email }),
    client.entities.AuditLog.count(base),
  ]);
  if (mine >= PER_USER_LIMIT || all >= GLOBAL_LIMIT) {
    return "Too many wrong portal vault key attempts. Try again in 15 minutes.";
  }
  const error = await checkVaultAccess(vaultKey);
  if (error && vaultKey) {
    await client.entities.AuditLog.create({
      actor: user.full_name || user.email,
      actor_email: user.email,
      action: "unlock",
      entity: "PortalCredential",
      summary: FAIL_SUMMARY,
    });
  }
  return error;
}

/** Non-admins may only use private files they uploaded themselves. */
export async function assertFileAccess(client, user, fileUri) {
  if (user.role === "admin") return;
  const isPrivate = /^(?:mp\/)?private[/:]/.test(fileUri);
  if (!isPrivate) return;
  if (!fileUri.includes(`/app-users/${user.id}/`)) {
    throw Object.assign(new Error("That file belongs to another record. Upload your own copy."), { status: 403 });
  }
}