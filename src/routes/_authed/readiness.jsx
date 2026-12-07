import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, FileWarning, Send } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import PriorityFlag from "@/components/shared/PriorityFlag";
import Filters from "@/components/shared/Filters";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import MissingRequestDialog from "@/components/readiness/MissingRequestDialog";
import RequestDetailDialog from "@/components/readiness/RequestDetailDialog";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { REP_LIST, STATES } from "@/lib/constants";
import { formatDate, providerReadiness, requestFunnel } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/readiness")({
  head: () => ({ meta: [{ title: "Readiness · Credentialing Tracker" }] }),
  component: ReadinessPage,
});

function ReadinessPage() {
  const data = useTracker();
  const role = useAppRole();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({});
  const [requestProvider, setRequestProvider] = useState(null);
  const [detail, setDetail] = useState(null);

  const rows = useMemo(() => {
    const scoped = role === "client" ? data.providers.filter((p) => p.practice_id === data.user?.practice_id) : data.providers;
    return scoped
      .filter((provider) => {
        if (filters.practice && provider.practice_id !== filters.practice) return false;
        if (filters.rep && provider.assigned_rep !== filters.rep) return false;
        if (filters.state && !(provider.states || []).includes(filters.state)) return false;
        if (filters.status) {
          const status = providerReadiness(provider.id, data).status;
          if (status !== filters.status) return false;
        }
        return true;
      })
      .map((provider) => {
        const readiness = providerReadiness(provider.id, data);
        const requests = data.requests.filter((request) => request.provider_id === provider.id);
        return {
          ...provider,
          readiness,
          practiceName: data.practices.find((practice) => practice.id === provider.practice_id)?.name || "No practice",
          openRequests: requests.filter((request) => request.status !== "received").length,
          missingTargets: [
            ...readiness.missingItems.map((item) => ({ type: "checklist", id: item.id, label: item.label })),
            ...readiness.missingPortals.map((item) => ({ type: "portal", id: item.id, label: item.portal_name })),
          ],
        };
      });
  }, [data, role, filters]);

  const openRequests = data.requests
    .filter((request) => request.status !== "received")
    .sort((a, b) => String(a.next_follow_up_date || "").localeCompare(String(b.next_follow_up_date || "")));
  const funnel = requestFunnel(data.requests);

  if (data.loading) {
    return (
      <>
        <PageHeader title="Readiness" description="Phase 1: are all documents and portals in place?" />
        <PageSkeleton rows={5} />
      </>
    );
  }

  const goodToGo = rows.filter((row) => row.readiness.status === "good_to_go").length;
  const blocked = rows.filter((row) => row.readiness.status === "blocked").length;
  const missingDocs = rows.reduce((sum, row) => sum + row.readiness.missingItems.length, 0);
  const missingPortals = rows.reduce((sum, row) => sum + row.readiness.missingPortals.length, 0);

  const columns = [
    {
      key: "provider",
      header: "Provider",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-foreground">
            {row.full_name}
            {row.credentials ? `, ${row.credentials}` : ""}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{row.practiceName}</p>
        </div>
      ),
    },
    { key: "rep", header: "Rep", render: (row) => row.assigned_rep || "Unassigned" },
    {
      key: "status",
      header: "Readiness",
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.readiness.status} />
          {row.readiness.missingCount ? (
            <span className="text-[11px] text-muted-foreground">
              {row.readiness.availableCount}/{row.readiness.requiredItems.length} documents
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "missing",
      header: "Missing by name",
      render: (row) =>
        row.readiness.missingCount ? (
          <div className="flex max-w-[300px] flex-wrap gap-1">
            {row.readiness.missingNames.slice(0, 3).map((name) => (
              <span key={name} className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700">
                {name}
              </span>
            ))}
            {row.readiness.missingNames.length > 3 ? (
              <span className="text-[10px] text-muted-foreground">+{row.readiness.missingNames.length - 3}</span>
            ) : null}
          </div>
        ) : (
          <StatusBadge status="good_to_go" label="Good to go" />
        ),
    },
    {
      key: "days",
      header: "Days missing",
      render: (row) =>
        row.readiness.missingCount ? <PriorityFlag priority="high" label={`${row.readiness.daysMissing}d`} /> : <span className="text-muted-foreground">None</span>,
    },
    {
      key: "requests",
      header: "Open requests",
      render: (row) => <span className="text-[13px]">{row.openRequests}</span>,
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          {row.missingTargets.length ? (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-[11px]"
              onClick={(event) => {
                event.stopPropagation();
                setRequestProvider(row);
              }}
            >
              <Send className="mr-1 h-3 w-3" />
              Request
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-[11px]"
            onClick={(event) => {
              event.stopPropagation();
              navigate({ to: "/providers/$providerId/readiness", params: { providerId: row.id } });
            }}
          >
            Open
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Readiness"
        description="Phase 1: are all documents and portals in place before any payer application?"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/providers">Providers</Link>
          </Button>
        }
      >
        <Filters
          fields={["practice", "rep", "state", "status"]}
          value={filters}
          onChange={setFilters}
          options={{
            practices: data.practices,
            reps: REP_LIST,
            states: STATES,
            status: [
              { value: "good_to_go", label: "Good to go" },
              { value: "blocked", label: "Blocked" },
              { value: "intake_pending", label: "Intake pending" },
            ],
          }}
        />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Good to go" value={goodToGo} icon={CheckCircle2} tone="success" hint="released to phase 2" />
        <KpiCard label="Blocked" value={blocked} icon={AlertTriangle} tone="danger" hint="missing items" />
        <KpiCard label="Missing documents" value={missingDocs} icon={FileWarning} tone="warning" hint="flagged by name" />
        <KpiCard label="Missing portals" value={missingPortals} icon={FileWarning} tone="danger" hint="access not available" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={(row) => navigate({ to: "/providers/$providerId/readiness", params: { providerId: row.id } })}
        empty={<EmptyState title="No providers match these filters" />}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-8" title="Open requests to providers" description="Documents and portals still outstanding" noPadding>
          {openRequests.length ? (
            <ul className="divide-y divide-border">
              {openRequests.map((request) => {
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
                          {provider?.full_name} · sent {formatDate(request.sent_date)} · {request.follow_up_count || 0} follow-up(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">next {formatDate(request.next_follow_up_date)}</span>
                        <StatusBadge status={request.status} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No open requests" description="Every requested document has been received." />
          )}
        </SectionCard>

        <SectionCard className="lg:col-span-4" title="Request funnel" description="Sent / Pending / No response / Received">
          <ul className="space-y-3">
            {[
              { key: "request_sent", label: "Sent", color: "#2563EB" },
              { key: "pending", label: "Pending", color: "#EA580C" },
              { key: "no_response", label: "No response", color: "#DC2626" },
              { key: "received", label: "Received", color: "#059669" },
            ].map((step) => {
              const total = Math.max(1, ...Object.values(funnel));
              return (
                <li key={step.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{step.label}</span>
                    <span className="font-semibold text-foreground">{funnel[step.key]}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full" style={{ width: `${(funnel[step.key] / total) * 100}%`, background: step.color }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      </div>

      <MissingRequestDialog
        provider={requestProvider}
        items={requestProvider?.missingTargets || []}
        open={Boolean(requestProvider)}
        onOpenChange={(next) => !next && setRequestProvider(null)}
      />
      <RequestDetailDialog request={detail} open={Boolean(detail)} onOpenChange={(next) => !next && setDetail(null)} />
    </div>
  );
}