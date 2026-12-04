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
      .filter((app) => matchesFilters(app, filters, data.providers))
      .sort((a, b) => String(a.next_followup_date || "9999").localeCompare(String(b.next_followup_date || "9999")));
  }, [data, filters, role]);

  const requests = data.requests
    .filter((request) => request.status !== "received")
    .filter((request) => {
      const provider = data.providers.find((item) => item.id === request.provider_id);
      if (filters.practice && provider?.practice_id !== filters.practice) return false;
      if (filters.rep && provider?.assigned_rep !== filters.rep) return false;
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
        description="Payer calls and provider document chases, sorted by what is due next."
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
              { header: "Rep", value: (row) => row.assigned_rep || "" },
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
        <KpiCard label="Applications tracked" value={applications.length} hint="submitted, in process or pending" />
        <KpiCard label="Overdue" value={overdue.length} tone="danger" icon={Clock} hint="past next follow-up" />
        <KpiCard label="Provider requests" value={requests.length} tone="warning" icon={Send} hint="documents outstanding" />
        <KpiCard
          label="Due this week"
          value={applications.filter((app) => app.next_followup_date && app.next_followup_date <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)).length}
          tone="info"
          hint="next 7 days"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-7" title="Payer applications" description="Log a follow-up from any row" noPadding>
          {applications.length ? (
            <ul className="divide-y divide-border">
              {applications.map((app) => {
                const provider = data.providers.find((item) => item.id === app.provider_id);
                const late = app.next_followup_date && app.next_followup_date < todayISO();
                return (
                  <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {provider?.full_name} · {app.payer_name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        last {formatDate(app.last_followup_date)} · next {formatDate(app.next_followup_date)}
                        {late ? " · overdue" : ""} · {app.assigned_rep || "unassigned"}
                      </p>
                      {app.remarks ? <p className="mt-2 whitespace-pre-wrap break-words text-xs text-foreground"><span className="font-medium">Remarks: </span>{app.remarks}</p> : null}
                      {app.followup_remarks ? <p className="mt-2 whitespace-pre-wrap break-words text-xs text-muted-foreground"><span className="font-medium">Follow-up history: </span>{app.followup_remarks}</p> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={app.status} />
                      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setSelected(app)}>
                        Log follow-up
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="Nothing to follow up" description="No submitted or in-process applications in this view." />
          )}
        </SectionCard>

        <SectionCard className="lg:col-span-5" title="Provider document requests" description="Missing items waiting on the provider" noPadding>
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