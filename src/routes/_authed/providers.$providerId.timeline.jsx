import { createFileRoute } from "@tanstack/react-router";
import SectionCard from "@/components/shared/SectionCard";
import Timeline from "@/components/shared/Timeline";
import ProviderSheetTable from "@/components/providers/ProviderSheetTable";
import { useTracker } from "@/lib/TrackerContext";

export const Route = createFileRoute("/_authed/providers/$providerId/timeline")({
  head: () => ({ meta: [{ title: "Timeline · Credentialing Tracker" }] }),
  component: ProviderTimelineTab,
});

function ProviderTimelineTab() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const applications = data.applications.filter((app) => app.provider_id === providerId);
  const appIds = new Set(applications.map((app) => app.id));

  const events = [
    ...data.statusHistory
      .filter((entry) => appIds.has(entry.application_id))
      .map((entry) => {
        const app = applications.find((item) => item.id === entry.application_id);
        return {
          id: `status-${entry.id}`,
          date: entry.date,
          title: `${app?.payer_name || "Application"} → ${entry.to_status.replace(/_/g, " ")}`,
          description: [entry.reason, entry.changed_by].filter(Boolean).join(" · "),
          tone: entry.to_status === "approved" ? "green" : entry.to_status === "denied" ? "red" : "blue",
        };
      }),
    ...data.followups
      .filter((followup) => appIds.has(followup.application_id))
      .map((followup) => {
        const app = applications.find((item) => item.id === followup.application_id);
        return {
          id: `followup-${followup.id}`,
          date: followup.date,
          title: `Follow-up · ${app?.payer_name || ""}`,
          description: followup.summary,
          tone: "amber",
        };
      }),
    ...data.requests
      .filter((request) => request.provider_id === providerId)
      .map((request) => ({
        id: `request-${request.id}`,
        date: request.sent_date,
        title: `Request sent · ${request.target_label}`,
        description: `${request.channel?.replace(/_/g, " ")} by ${request.sent_by || "team"} · ${request.status.replace(/_/g, " ")}`,
        tone: request.status === "received" ? "green" : request.status === "no_response" ? "red" : "blue",
      })),
    ...data.attachments
      .filter((attachment) => appIds.has(attachment.application_id))
      .map((attachment) => ({
        id: `attachment-${attachment.id}`,
        date: attachment.created_date,
        title: `Attachment · ${attachment.type.replace(/_/g, " ")}`,
        description: attachment.file_name,
        tone: "green",
      })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="space-y-4">
      <SectionCard title="Timeline" description="Requests, status changes, follow-ups and documents">
        <Timeline items={events} emptyLabel="No activity recorded for this provider yet." />
      </SectionCard>
      <ProviderSheetTable providerId={providerId} />
    </div>
  );
}