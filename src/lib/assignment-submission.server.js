const KEEP_STATUS = ["submitted", "in_process", "approved"];

// A completed assignment counts as a submission: it updates the application and the main logs.
export async function logAssignmentSubmission(client, assignment, user, { fileUri, fileName, notes }) {
  const app = await client.entities.Application.get(assignment.application_id);
  const today = new Date().toISOString().slice(0, 10);
  const actor = user.full_name || user.email;
  const status = KEEP_STATUS.includes(app.status) ? app.status : "submitted";
  await client.entities.Application.update(app.id, {
    status, submitted_date: today, last_worked_date: today,
    submission_screenshot: fileUri, submission_screenshot_name: fileName,
  });
  if (status !== app.status) {
    await client.entities.StatusHistory.create({ application_id: app.id, from_status: app.status, to_status: status, reason: "Submitted through assignment", changed_by: actor, date: new Date().toISOString() });
  }
  await client.entities.Followup.create({
    application_id: app.id, provider_id: app.provider_id, date: today, method: "portal", outcome: "progress",
    summary: `Submitted by ${assignment.assignee_name} through assignment.${notes ? ` ${notes}` : ""}`, author: actor,
  });
}