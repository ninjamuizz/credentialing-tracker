import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, AlertTriangle, Users } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import Filters from "@/components/shared/Filters";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { REP_LIST, STATES } from "@/lib/constants";
import { OPEN_STATUSES, formatDate, providerReadiness } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/providers/")({
  head: () => ({ meta: [{ title: "Providers · Credentialing Tracker" }] }),
  component: ProvidersPage,
});

function ProvidersPage() {
  const data = useTracker();
  const role = useAppRole();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({});

  const rows = useMemo(() => {
    const scoped = role === "client" ? data.providers.filter((p) => p.practice_id === data.user?.practice_id) : data.providers;
    return scoped
      .filter((provider) => {
        if (filters.practice && provider.practice_id !== filters.practice) return false;
        if (filters.rep && provider.assigned_rep !== filters.rep) return false;
        if (filters.state && !(provider.states || []).includes(filters.state)) return false;
        if (filters.readiness) {
          const status = providerReadiness(provider.id, data).status;
          if (filters.readiness === "good_to_go" && status !== "good_to_go") return false;
          if (filters.readiness === "blocked" && status !== "blocked") return false;
          if (filters.readiness === "intake_pending" && status !== "intake_pending") return false;
        }
        return true;
      })
      .map((provider) => {
        const readiness = providerReadiness(provider.id, data);
        const apps = data.applications.filter((app) => app.provider_id === provider.id);
        const open = apps.filter((app) => OPEN_STATUSES.includes(app.status));
        const nextFollow = apps
          .filter((app) => app.next_followup_date)
          .map((app) => app.next_followup_date)
          .sort()[0];
        return {
          ...provider,
          readiness,
          practiceName: data.practices.find((practice) => practice.id === provider.practice_id)?.name || "No practice",
          openCount: open.length,
          approvedCount: apps.filter((app) => app.status === "approved").length,
          nextFollow,
        };
      });
  }, [data, role, filters]);

  if (data.loading) {
    return (
      <>
        <PageHeader title="Providers" description="Every clinician, their practice and readiness state." />
        <PageSkeleton rows={5} />
      </>
    );
  }

  const goodToGo = rows.filter((row) => row.readiness.status === "good_to_go").length;
  const blocked = rows.filter((row) => row.readiness.status === "blocked").length;

  const columns = [
    {
      key: "name",
      header: "Provider",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
            {row.full_name?.split(" ").map((part) => part[0]).slice(0, 2).join("")}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">
              {row.full_name}
              {row.credentials ? `, ${row.credentials}` : ""}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.specialty || "Specialty not set"} · NPI {row.npi || "not set"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "practice",
      header: "Practice",
      render: (row) => (
        <div className="max-w-[220px]">
          <p className="truncate text-[13px] text-foreground">{row.practiceName}</p>
          <p className="text-[11px] text-muted-foreground">{(row.states || []).join(", ") || "No states"}</p>
        </div>
      ),
    },
    { key: "rep", header: "Rep", render: (row) => <span className="text-[13px]">{row.assigned_rep || "Unassigned"}</span> },
    {
      key: "readiness",
      header: "Readiness",
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.readiness.status} />
          {row.readiness.missingCount ? (
            <span className="text-[11px] text-muted-foreground">{row.readiness.missingCount} missing</span>
          ) : null}
        </div>
      ),
    },
    {
      key: "apps",
      header: "Applications",
      render: (row) => (
        <div className="text-[13px]">
          <span className="font-medium text-foreground">{row.openCount}</span>
          <span className="text-muted-foreground"> open · {row.approvedCount} approved</span>
        </div>
      ),
    },
    {
      key: "next",
      header: "Next follow-up",
      render: (row) => (
        <span className="text-[12px] text-muted-foreground">{row.nextFollow ? formatDate(row.nextFollow) : "Not scheduled"}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (row) => (
        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link to="/providers/$providerId" params={{ providerId: row.id }}>
            Open
            <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Providers"
        description="Every clinician, their practice and readiness state."
        actions={
          role === "admin" || role === "manager" ? (
            <Button size="sm" asChild>
              <Link to="/import">Add or import provider</Link>
            </Button>
          ) : null
        }
      >
        <Filters
          fields={["practice", "rep", "state", "readiness"]}
          value={filters}
          onChange={setFilters}
          options={{
            practices: data.practices,
            providers: data.providers,
            reps: REP_LIST,
            states: STATES,
            readiness: [
              { value: "good_to_go", label: "Good to go" },
              { value: "blocked", label: "Blocked" },
              { value: "intake_pending", label: "Intake pending" },
            ],
          }}
        />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Providers" value={rows.length} icon={Users} hint="in view" />
        <KpiCard label="Good to go" value={goodToGo} icon={CheckCircle2} tone="success" hint="ready for phase 2" />
        <KpiCard label="Blocked" value={blocked} icon={AlertTriangle} tone="danger" hint="missing items" />
        <KpiCard
          label="Open applications"
          value={rows.reduce((sum, row) => sum + row.openCount, 0)}
          icon={Users}
          tone="info"
          hint="across these providers"
        />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={(row) => navigate({ to: "/providers/$providerId", params: { providerId: row.id } })}
        empty={
          <EmptyState
            title="No providers match these filters"
            description="Clear the filters, or import providers from the old tracker."
          />
        }
      />
    </div>
  );
}