import { useMemo } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import DonutChart from "@/components/charts/DonutChart";
import TrendChart from "@/components/charts/TrendChart";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { OPEN_STATUSES, monthlySeries, portfolioStatusMix, portfolioTotals, providerReadiness, statusCounts } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/practices/$practiceId")({
  head: () => ({ meta: [{ title: "Practice · Credentialing Tracker" }] }),
  component: PracticeDetailPage,
});

function PracticeDetailPage() {
  const { practiceId } = Route.useParams();
  const data = useTracker();
  const role = useAppRole();
  const navigate = useNavigate();
  const practice = data.practices.find((item) => item.id === practiceId);

  const providers = data.providers.filter((provider) => provider.practice_id === practiceId);
  const apps = data.applications.filter((app) => providers.some((provider) => provider.id === app.provider_id));
  const readiness = useMemo(() => providers.map((provider) => ({ provider, readiness: providerReadiness(provider.id, data) })), [providers, data]);

  if (data.loading) return <PageSkeleton rows={5} />;
  if (!practice) {
    return (
      <EmptyState
        title="Practice not found"
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/practices">Back to practices</Link>
          </Button>
        }
      />
    );
  }

  const scopeIds = new Set(providers.map((provider) => provider.id));
  const mix = portfolioStatusMix(providers, apps, scopeIds);
  const { total: effectiveTotal, open: effectiveOpen } = portfolioTotals(mix);
  const counts = statusCounts(apps);
  const goodToGo = readiness.filter((row) => row.readiness.status === "good_to_go").length;

  return (
    <div className="animate-fade-rise">
      <Link to="/practices" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" />
        All practices
      </Link>

      <div className="card-surface mb-4 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-foreground">{practice.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[practice.legal_name, practice.state, practice.email || "No email"].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {role === "client" ? (
              <span className="rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                Client read-only view
              </span>
            ) : null}
            <StatusBadge status={goodToGo === providers.length && providers.length ? "good_to_go" : "blocked"} label={`${goodToGo}/${providers.length} ready`} />
          </div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Providers" value={providers.length} hint="in this practice" />
        <KpiCard label="Good to go" value={goodToGo} tone="success" hint="ready for phase 2" />
        <KpiCard label="Open applications" value={effectiveOpen} tone="info" hint={`${effectiveTotal} in total`} />
        <KpiCard label="Approved" value={mix.approved || 0} tone="success" hint="all payers" />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-7" title="Providers" description="Readiness per provider" noPadding>
          <DataTable
            compact
            className="rounded-none border-0"
            columns={[
              {
                key: "name",
                header: "Provider",
                render: (row) => (
                  <div>
                    <p className="text-[13px] font-medium text-foreground">
                      {row.provider.full_name}
                      {row.provider.credentials ? `, ${row.provider.credentials}` : ""}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{row.provider.specialty || "Specialty not set"}</p>
                  </div>
                ),
              },
              { key: "rep", header: "Rep", render: (row) => row.provider.assigned_rep || "Unassigned" },
              { key: "status", header: "Readiness", render: (row) => <StatusBadge status={row.readiness.status} /> },
              {
                key: "missing",
                header: "Missing",
                render: (row) => (row.readiness.missingCount ? `${row.readiness.missingCount} item(s)` : "None"),
              },
            ]}
            rows={readiness}
            onRowClick={(row) => navigate({ to: "/providers/$providerId", params: { providerId: row.provider.id } })}
            empty={<EmptyState title="No providers yet" />}
          />
        </SectionCard>

        <SectionCard className="lg:col-span-5" title="Application status mix" description="Across this practice">
          {effectiveTotal > 0 ? (
            <DonutChart
              data={Object.entries(mix).map(([status, value]) => ({
                name: status === "suspended" ? "Suspended" : status.replace(/_/g, " "),
                value,
                color:
                  status === "approved"
                    ? "#059669"
                    : status === "denied"
                      ? "#B91C1C"
                      : status === "in_process"
                        ? "#D97706"
                        : status === "pending"
                          ? "#EA580C"
                          : status === "submitted"
                            ? "#2563EB"
                            : status === "suspended"
                              ? "#7C3AED"
                              : "#94A3B8",
              }))}
              centerLabel="applications"
            />
          ) : (
            <EmptyState title="No applications yet" />
          )}
        </SectionCard>
      </div>

      <SectionCard className="mt-4" title="Submissions & approvals" description="Last six months">
        <TrendChart
          data={monthlySeries(apps)}
          series={[
            { key: "submissions", label: "Submissions", color: "#DC2626" },
            { key: "approvals", label: "Approvals", color: "#059669" },
          ]}
        />
      </SectionCard>
    </div>
  );
}