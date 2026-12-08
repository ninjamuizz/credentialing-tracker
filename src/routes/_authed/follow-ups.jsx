import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, Send } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import Filters from "@/components/shared/Filters";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import ExportMenu from "@/components/shared/ExportMenu";
import { Button } from "@/components/ui/button";
import ApplicationDrawer from "@/components/credentialing/ApplicationDrawer";
import RequestDetailDialog from "@/components/readiness/RequestDetailDialog";
import ProviderFollowupModule from "@/components/followups/ProviderFollowupModule";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { REP_LIST } from "@/lib/constants";
import { formatDate, matchesFilters, todayISO } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/follow-ups")({
  head: () => ({ meta: [{ title: "Follow-ups · Credentialing Tracker" }] }),
  component: FollowupsPage,
});

function FollowupsPage() {
  const data = useTracker();
  const role = useAppRole();
  const [filters, setFilters] = useState({});
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);

  const applications = useMemo(() => {
    const scoped = role === "client" ? [] : data.applications;
    return scoped
      .filter((app) => ["submitted", "in_process", "pending"].includes(app.status))
      .filter((app) => matchesFilters(app, filters, data.providers));
  }, [data, filters, role]);

  const grouped = useMemo(() => {
    const map = new Map();
    applications.forEach((app) => {
      if (!map.has(app.provider_id)) map.set(app.provider_id, []);
      map.get(app.provider_id).push(app);
    });
    return [...map.entries()]
      .map(([providerId, apps]) => {
        const provider = data.providers.find((item) => item.id === providerId);
        const practice = data.practices.find((item) => item.id === provider?.practice_id);
        const overdue = apps.filter((app) => app.next_followup_date && app.next_followup_date < todayISO()).length;
        return { provider, practice, apps, overdue };
      })
      .filter((row) => row.provider)
      .sort((a, b) => b.overdue - a.overdue || b.apps.length - a.apps.length);
  }, [applications, data.providers, data.practices]);

  const requests = data.requests
    .filter((request) => request.status !== "received")
    .filter((request) => {
      const provider = data.providers.find((item) => item.id === request.provider_id);
      if (filters.practice && provider?.practice_id !== filters.practice) return false;
      if (filters.rep && provider?.assigned_rep !== filters.rep) return false;
      if (filters.provider && provider?.id !== filters.provider) return false;
      return true;
    })
    .sort((a, b) => String(a.next_follow_up_date || "9999").localeCompare(String(b.next_follow_up_date || "9999")));

  const current = selected ? data.applications.find((app) => app.id === selected.id) || selected : null;
  const overdue = applications.filter((app) => app.next_followup_date && app.next_followup_date < todayISO());

  if (data.loading) {
    return (
      <>
        <PageHeader title="Follow-ups" description="Every conversation, logged and locked." />
        <PageSkeleton rows={5} />
      </>
    );
  }

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Follow-ups"
        description="Grouped by provider. Open a provider to see their payer applications needing a call."
        actions={
          <ExportMenu
            filename="follow-ups"
            title="Follow-up schedule"
            columns={[
              { header: "Provider", value: (row) => data.providers.find((p) => p.id === row.provider_id)?.full_name || "" },
              { header: "Payer", value: (row) => row.payer_name },
              { header: "Status", value: (row) => row.status },
              { header: "Last follow-up", value: (row) => row.last_followup_date || "" },
              { header: "Next follow-up", value: (row) => row.next_followup_date || "" },
              { header: "Reps", value: (row) => (row.assigned_rep_emails || []).join(", ") },
            ]}
            rows={applications}
          />
        }
      >
        <Filters
          fields={["practice", "provider", "payer", "rep", "lineOfBusiness"]}
          value={filters}
          onChange={setFilters}
          options={{ practices: data.practices, providers: data.providers, payers: data.payers, reps: REP_LIST, lines: ["Medicare", "Medicaid", "Commercial"] }}
        />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Providers with follow-ups" value={grouped.length} hint="have open applications" />
        <KpiCard label="Applications tracked" value={applications.length} hint="submitted, in process or pending" />
        <KpiCard label="Overdue" value={overdue.length} tone="danger" icon={Clock} hint="past next follow-up" />
        <KpiCard label="Provider requests" value={requests.length} tone="warning" icon={Send} hint="documents outstanding" />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard
          className="lg:col-span-8"
          title="Follow-ups by provider"
          description="Open a provider module to see their payer applications and log a follow-up"
          noPadding
        >
          {grouped.length ? (
            <div className="space-y-3 p-4">
              {grouped.map((row) => (
                <ProviderFollowupModule
                  key={row.provider.id}
                  provider={row.provider}
                  practice={row.practice}
                  applications={row.apps}
                  onLog={(app) => setSelected(app)}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="Nothing to follow up" description="No submitted or in-process applications in this view." />
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-4"
          title="Provider document requests"
          description="Missing items waiting on the provider"
          noPadding
        >
          {requests.length ? (
            <ul className="divide-y divide-border">
              {requests.map((request) => {
                const provider = data.providers.find((item) => item.id === request.provider_id);
                return (
                  <li key={request.id}>
                    <button
                      type="button"
                      onClick={() => setDetail(request)}
                      className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-secondary/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">{request.target_label}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {provider?.full_name} · next {formatDate(request.next_follow_up_date)}
                        </p>
                      </div>
                      <StatusBadge status={request.status} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No provider requests" />
          )}
        </SectionCard>
      </div>

      <ApplicationDrawer application={current} open={Boolean(current)} onOpenChange={(next) => !next && setSelected(null)} />
      <RequestDetailDialog request={detail} open={Boolean(detail)} onOpenChange={(next) => !next && setDetail(null)} />
    </div>
  );
}