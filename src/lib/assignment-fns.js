import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isManager, requireUser } from "@/lib/auth-middleware";
import { assertFileAccess } from "@/lib/access.server";
import { logAssignmentSubmission } from "@/lib/assignment-submission.server";

const id = z.string().min(1).max(100);
export const listAssignments = createServerFn({ method: "GET" }).middleware([requireUser])
  .validator(z.object({ applicationId: id.optional(), status: z.enum(["assigned", "done"]).optional(), cursor: z.string().max(2000).optional() }))
  .handler(async ({ data, context }) => {
    const query = { ...(data.applicationId ? { application_id: data.applicationId } : {}), ...(data.status ? { status: data.status } : {}) };
    const entity = context.getBase44().entities.ApplicationAssignment;
    const [page, total] = await Promise.all([entity.filter(query, { sort: "-assigned_at", limit: 20, ...(data.cursor ? {cursor: data.cursor} : {}) }), entity.count(query)]);
    return { ...page, total };
  });
export const assignApplication = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ applicationId: id, name: z.enum(["Naba", "Umair Kyani", "Laraib Arshad"]), email: z.string().trim().toLowerCase().email().max(200), instructions: z.string().max(2000) }))
  .handler(async ({ data, context }) => {
    const user = context.user;
    if (!isManager(user)) throw new Error("Only admins and managers can assign applications.");
    const client = context.getBase44().asServiceRole;
    const app = await client.entities.Application.get(data.applicationId);
    const users = await client.entities.User.filter({ email: data.email });
    if (!users.length) throw new Error("This email is not an app user yet. Invite them first, then assign the application.");
    const duplicates = await client.entities.ApplicationAssignment.count({ application_id: app.id, assignee_email: data.email, status: "assigned" });
    if (duplicates) throw new Error("This person already has an open assignment for this application.");
    const provider = await client.entities.Provider.get(app.provider_id);
    const assignment = await client.entities.ApplicationAssignment.create({ application_id: app.id, provider_id: app.provider_id, provider_name: provider.full_name, payer_name: app.payer_name, assignee_name: data.name, assignee_email: data.email, assigned_by: user.full_name || user.email, assigned_by_email: user.email, assigned_at: new Date().toISOString(), status: "assigned", instructions: data.instructions });
    const reps = app.assigned_rep_emails || [];
    if (!reps.includes(data.email)) await client.entities.Application.update(app.id, { assigned_rep_emails: [...reps, data.email] });
    await client.entities.Notification.create({ title: `Application assigned: ${app.payer_name}`, message: `${provider.full_name}. Assigned to ${data.name} by ${assignment.assigned_by} at ${assignment.assigned_at}. ${data.instructions}`, priority: "normal", link: "/assigning", kind: `assignment:${assignment.id}`, provider_id: app.provider_id, assignee_email: data.email, cleared: false });
    await client.entities.AuditLog.create({ actor: assignment.assigned_by, actor_email: user.email, action: "create", entity: "ApplicationAssignment", entity_id: assignment.id, summary: `${app.payer_name} for ${provider.full_name} assigned to ${data.name} (${data.email})` });
    return { id: assignment.id };
  });
const managerOnly = (user) => { if (!isManager(user)) throw new Error("Only admins and managers can change assignments."); };
export const removeApplicationRep = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ applicationId: id, email: z.string().trim().toLowerCase().max(200) }))
  .handler(async ({ data, context }) => {
    managerOnly(context.user);
    const client = context.getBase44().asServiceRole;
    const app = await client.entities.Application.get(data.applicationId);
    await client.entities.Application.update(app.id, { assigned_rep_emails: (app.assigned_rep_emails || []).filter((email) => email !== data.email) });
    await client.entities.AuditLog.create({ actor: context.user.full_name || context.user.email, actor_email: context.user.email, action: "update", entity: "Application", entity_id: app.id, summary: `Removed ${data.email} from ${app.payer_name}` });
    return { ok: true };
  });
export const deleteAssignment = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => {
    managerOnly(context.user);
    const client = context.getBase44().asServiceRole;
    const assignment = await client.entities.ApplicationAssignment.get(data.id);
    await client.entities.ApplicationAssignment.delete(assignment.id);
    await client.entities.AuditLog.create({ actor: context.user.full_name || context.user.email, actor_email: context.user.email, action: "delete", entity: "ApplicationAssignment", entity_id: assignment.id, summary: `Removed task ${assignment.payer_name} for ${assignment.assignee_email}` });
    return { ok: true };
  });
export const completeAssignment = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id, fileUri: z.string().min(1).max(2048).refine((uri) => /^(?:mp\/)?private[/:]/.test(uri), "Upload a private screenshot."), fileName: z.string().min(1).max(255).regex(/\.(png|jpe?g|webp|gif)$/i), notes: z.string().max(2000) }))
  .handler(async ({ data, context }) => {
    const user = context.user;
    const assignment = await context.getBase44().entities.ApplicationAssignment.get(data.id);
    if (assignment.assignee_email.toLowerCase() !== user.email.toLowerCase()) throw new Error("Only the assigned person can complete this work.");
    if (assignment.status === "done") return { ok: true };
    const client = context.getBase44().asServiceRole;
    await assertFileAccess(client, user, data.fileUri);
    await client.entities.ApplicationAssignment.update(assignment.id, { status: "done", proof_file_uri: data.fileUri, proof_file_name: data.fileName, completion_notes: data.notes, completed_at: new Date().toISOString(), completed_by_email: user.email });
    await logAssignmentSubmission(client, assignment, user, data);
    await client.entities.Notification.updateMany({ kind: `assignment:${assignment.id}`, assignee_email: assignment.assignee_email, cleared: false }, { $set: { cleared: true } });
    await client.entities.Notification.create({ title: `Assignment completed: ${assignment.payer_name}`, message: `${assignment.assignee_name} completed work for ${assignment.provider_name} with a screenshot.`, assignee_email: assignment.assigned_by_email, priority: "normal", kind: `assignment:done:${assignment.id}`, link: "/assigning", provider_id: assignment.provider_id, cleared: false });
    await client.entities.AuditLog.create({ actor: user.full_name || user.email, actor_email: user.email, action: "update", entity: "ApplicationAssignment", entity_id: assignment.id, summary: `Completed ${assignment.payer_name} assignment with screenshot proof` });
    return { ok: true };
  });
export const replaceAssignmentProof = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ id, fileUri: z.string().min(1).max(2048).refine((uri) => /^(?:mp\/)?private[/:]/.test(uri), "Upload a private screenshot."), fileName: z.string().min(1).max(255).regex(/\.(png|jpe?g|webp|gif)$/i) }))
  .handler(async ({ data, context }) => {
    const user = context.user;
    const client = context.getBase44().asServiceRole;
    const assignment = await client.entities.ApplicationAssignment.get(data.id);
    const mine = assignment.assignee_email.toLowerCase() === user.email.toLowerCase();
    if (!mine && !isManager(user)) throw new Error("Only the assigned person or a manager can change this screenshot.");
    if (assignment.status !== "done") throw new Error("Only completed assignments have a screenshot to change.");
    await assertFileAccess(client, user, data.fileUri);
    await client.entities.ApplicationAssignment.update(assignment.id, { proof_file_uri: data.fileUri, proof_file_name: data.fileName });
    const app = await client.entities.Application.get(assignment.application_id);
    if (!app.submission_screenshot || app.submission_screenshot === assignment.proof_file_uri) {
      await client.entities.Application.update(app.id, { submission_screenshot: data.fileUri, submission_screenshot_name: data.fileName });
    }
    await client.entities.AuditLog.create({ actor: user.full_name || user.email, actor_email: user.email, action: "update", entity: "ApplicationAssignment", entity_id: assignment.id, summary: `Replaced screenshot on ${assignment.payer_name} for ${assignment.provider_name}` });
    return { ok: true };
  });