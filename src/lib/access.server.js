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

/** Refuses private files that belong to records the caller may not read. */
export async function assertFileAccess(client, user, fileUri) {
  if (!fileUri.startsWith("mp/private/") || user.role === "admin") return;
  const [assignments, applications] = await Promise.all([
    client.entities.ApplicationAssignment.filter({ proof_file_uri: fileUri }),
    client.entities.Application.count({ source_file_uri: fileUri }),
  ]);
  const blocked =
    applications > 0 ||
    assignments.some((a) => a.assignee_email !== user.email && a.assigned_by_email !== user.email);
  if (blocked) {
    throw Object.assign(new Error("That file belongs to another record. Upload your own copy."), { status: 403 });
  }
}