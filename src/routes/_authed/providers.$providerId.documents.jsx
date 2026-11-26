import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import FileLink from "@/components/shared/FileLink";
import EmptyState from "@/components/shared/EmptyState";
import { useTracker } from "@/lib/TrackerContext";
import { daysBetween, formatDate, providerReadiness, todayISO } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/providers/$providerId/documents")({
  head: () => ({ meta: [{ title: "Documents · Credentialing Tracker" }] }),
  component: ProviderDocumentsTab,
});

function ProviderDocumentsTab() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const readiness = providerReadiness(providerId, data);
  const applications = data.applications.filter((app) => app.provider_id === providerId);
  const attachments = data.attachments.filter((attachment) =>
    applications.some((app) => app.id === attachment.application_id),
  );

  const expiring = readiness.items
    .filter((item) => item.expires_on && item.state === "available")
    .map((item) => ({ ...item, daysLeft: daysBetween(todayISO(), item.expires_on) }))
    .filter((item) => item.daysLeft !== null && item.daysLeft <= 90)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  return (
    <div className="space-y-4">
      {expiring.length ? (
        <SectionCard title="Expiring soon" description="Licences, DEA, malpractice and CAQH re-attestation">
          <ul className="space-y-2">
            {expiring.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <div>
                  <p className="text-[13px] font-medium text-amber-900">{item.label}</p>
                  <p className="text-[11px] text-amber-700">Expires {formatDate(item.expires_on)}</p>
                </div>
                <span className={`text-xs font-semibold ${item.daysLeft <= 30 ? "text-primary" : "text-amber-700"}`}>
                  {item.daysLeft} days
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      <SectionCard title="Readiness documents" description="Everything collected during intake" noPadding>
        <ul className="divide-y divide-border">
          {readiness.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.category || "Document"} · {item.source || "manual"}
                    {item.expires_on ? ` · expires ${formatDate(item.expires_on)}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={item.state} />
                {item.file_url ? <FileLink fileUrl={item.file_url} fileName={item.file_name || "Open"} /> : null}
              </div>
            </li>
          ))}
        </ul>
        {!readiness.items.length ? <EmptyState title="No documents yet" /> : null}
      </SectionCard>

      <SectionCard title="Payer attachments" description="Contracts, letters and fee schedules received" noPadding>
        <ul className="divide-y divide-border">
          {attachments.map((attachment) => {
            const app = applications.find((item) => item.id === attachment.application_id);
            return (
              <li key={attachment.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">{attachment.file_name || "File"}</p>
                  <p className="text-[11px] capitalize text-muted-foreground">
                    {attachment.type.replace(/_/g, " ")} · {app?.payer_name}
                  </p>
                </div>
                <FileLink fileUrl={attachment.file_url} fileName="Open" />
              </li>
            );
          })}
        </ul>
        {!attachments.length ? <EmptyState title="No payer attachments yet" description="They appear here once an application is approved." /> : null}
      </SectionCard>
    </div>
  );
}