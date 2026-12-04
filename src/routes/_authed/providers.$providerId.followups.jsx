import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import ApplicationDrawer from "@/components/credentialing/ApplicationDrawer";
import { useTracker } from "@/lib/TrackerContext";
import { formatDate, todayISO } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/providers/$providerId/followups")({
  head: () => ({ meta: [{ title: "Follow-ups · Credentialing Tracker" }] }),
  component: ProviderFollowupsTab,
});

function ProviderFollowupsTab() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const [selected, setSelected] = useState(null);

  const applications = data.applications.filter((app) => app.provider_id === providerId);
  const followups = data.followups
    .filter((followup) => applications.some((app) => app.id === followup.application_id))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const current = selected ? applications.find((app) => app.id === selected.id) || selected : null;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <SectionCard className="lg:col-span-7" title="Follow-up log" description="Immutable record of every conversation" noPadding>
        {followups.length ? (
          <ul className="divide-y divide-border">
            {followups.map((followup) => {
              const app = applications.find((item) => item.id === followup.application_id);
              return (
                <li key={followup.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-foreground">{app?.payer_name}</p>
                    <span className="text-[11px] text-muted-foreground">{formatDate(followup.date)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">{followup.summary}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {followup.method?.replace(/_/g, " ")}
                    {followup.contact_person ? ` · ${followup.contact_person}` : ""}
                    {followup.call_reference ? ` · Ref ${followup.call_reference}` : ""}
                    {followup.author ? ` · ${followup.author}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="No follow-ups yet" description="Log one from any application." />
        )}
      </SectionCard>

      <SectionCard className="lg:col-span-5" title="Applications needing a call" description="Sorted by next follow-up" noPadding>
        <ul className="divide-y divide-border">
          {applications
            .filter((app) => ["submitted", "in_process", "pending"].includes(app.status))
            .sort((a, b) => String(a.next_followup_date || "9999").localeCompare(String(b.next_followup_date || "9999")))
            .map((app) => {
              const overdue = app.next_followup_date && app.next_followup_date < todayISO();
              return (
                <li key={app.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{app.payer_name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      next {formatDate(app.next_followup_date)} {overdue ? "· overdue" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={app.status} />
                    <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setSelected(app)}>
                      Log
                    </Button>
                  </div>
                </li>
              );
            })}
          {!applications.filter((app) => ["submitted", "in_process", "pending"].includes(app.status)).length ? (
            <EmptyState title="Nothing to follow up" />
          ) : null}
        </ul>
      </SectionCard>

      <ApplicationDrawer application={current} open={Boolean(current)} onOpenChange={(next) => !next && setSelected(null)} />
    </div>
  );
}