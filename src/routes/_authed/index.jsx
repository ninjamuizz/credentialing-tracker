import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Users,
} from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import KpiCard from "@/components/shared/KpiCard";
import StatusBadge from "@/components/shared/StatusBadge";
import PriorityFlag from "@/components/shared/PriorityFlag";
import Filters from "@/components/shared/Filters";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import DonutChart from "@/components/charts/DonutChart";
import PracticeReportSummary from "@/components/dashboard/PracticeReportSummary";
import JourneySection from "@/components/dashboard/JourneySection";
import { PracticeChartCard, PracticeTableCard, usePracticeRows } from "@/components/dashboard/PracticeSection";
import { FixPriorityCard, PayerCard } from "@/components/dashboard/PayerFixSection";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { REP_LIST, STATES } from "@/lib/constants";
import { refreshAutomations } from "@/lib/server-fns";
import useChartApplications from "@/hooks/useChartApplications";
import {
  ACTIVE_STATUSES,
  applicationStaleness,
  daysSince,
  formatDate,
  matchesFilters,
  missingByCategory,
  portfolioTotals,
  providerReadiness,
  requestFunnel,
  staleTone,
  todayISO,
} from "@/lib/tracker";
import { classifyBlocker } from "@/lib/analytics";

const closedAsPanel = (app) =>
  app.status === "pending" && classifyBlocker(app).key === "closed" ? { ...app, status: "panel_closed" } : app;

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Dashboard · Credentialing Tracker" }] }),
  component: DashboardPage,
});

const STATUS_COLORS = {
  not_started: "#94A3B8",
  submitted: "#2563EB",
  in_process: "#D97706",
  pending: "#EA580C",
  panel_closed: "#9CA3AF",
  out_of_state: "#64748B",
  approved: "#059669",
  denied: "#B91C1C",
  withdrawn: "#CBD5E1",
  suspended: "#7C3AED",
};

const STATUS_LABELS = {
  not_started: "Not started",
  submitted: "Submitted (incl. in process)",
  in_process: "In process",
  pending: "Pending",
  panel_closed: "Panel closed",
  out_of_state: "Out of state",
  approved: "Approved",
  denied: "Denied",
  withdrawn: "Withdrawn",
  suspended: "Suspended",
};

function DashboardPage() {
  const data = useTracker();
  const role = useAppRole();
  const [filters, setFilters] = useState({});
  const ranRef = useRef(false);
  const runAutomations = useServerFn(refreshAutomations);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    const key = "ct:automation";
    if (typeof window === "undefined" || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    runAutomations({})
      .then(() => data.refresh())
      .catch(() => {});
  }, [runAutomations, data]);

  const { providers, practices, applications, requests, notifications, checklistItems, payers } = data;

  const chartSource = useChartApplications(role === "rep", applications);
  const payerProviderIds = useMemo(
    () => new Set(filters.payer ? chartSource.filter((app) => app.payer_name === filters.payer).map((app) => app.provider_id) : []),
    [chartSource, filters.payer],
  );

  const scopedProviders = useMemo(() => {
    const base = role === "client" ? providers.filter((p) => p.practice_id === data.user?.practice_id) : providers;
    return base.filter((provider) => {
      if (filters.practice && provider.practice_id !== filters.practice) return false;
      if (filters.rep && provider.assigned_rep !== filters.rep) return false;
      if (filters.state && !(provider.states || []).includes(filters.state)) return false;
      if (filters.payer && !payerProviderIds.has(provider.id)) return false;
      return true;
    });
  }, [providers, role, filters, data.user, payerProviderIds]);

  const scopedIds = useMemo(() => new Set(scopedProviders.map((provider) => provider.id)), [scopedProviders]);
  const scopedApps = useMemo(
    () => applications.filter((app) => scopedIds.has(app.provider_id) && matchesFilters(app, { payer: filters.payer }, providers)).map(closedAsPanel),
    [applications, scopedIds, filters.payer, providers],
  );
  const reportApps = useMemo(
    () => chartSource.filter((app) => scopedIds.has(app.provider_id) && matchesFilters(app, { payer: filters.payer }, providers)),
    [chartSource, scopedIds, filters.payer, providers],
  );
  const chartApps = useMemo(() => reportApps.map(closedAsPanel), [reportApps]);
  const scopedRequests = useMemo(
    () => requests.filter((request) => scopedIds.has(request.provider_id)),
    [requests, scopedIds],
  );
  const scopedChecklist = useMemo(
    () => checklistItems.filter((item) => scopedIds.has(item.provider_id)),
    [checklistItems, scopedIds],
  );

  const readiness = useMemo(
    () => scopedProviders.map((provider) => ({ provider, readiness: providerReadiness(provider.id, data) })),
    [scopedProviders, data],
  );

  const goodToGo = readiness.filter((row) => row.readiness.status === "good_to_go").length;
  const blocked = readiness.filter((row) => row.readiness.status === "blocked").length;
  // Counted only from real application records, so every card and chart uses the same numbers.
  const mix = chartApps.reduce((acc, app) => ({ ...acc, [app.status]: (acc[app.status] || 0) + 1 }), {});
  const { total: effectiveTotal, open: effectiveOpen, awaiting: effectiveAwaiting } = portfolioTotals(mix);
  const overdueFollowups = chartApps.filter(
    (app) => ACTIVE_STATUSES.includes(app.status) && app.next_followup_date && app.next_followup_date < todayISO(),
  );
  const funnel = requestFunnel(scopedRequests);

  const attention = useMemo(() => {
    const notes = notifications
      .filter((note) => !note.cleared)
      .sort((a, b) => (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0))
      .slice(0, 4)
      .map((note) => ({
        id: note.id,
        title: note.title,
        subtitle: note.message,
        link: note.link,
        priority: note.priority,
        days: note.days_missing,
      }));
    if (notes.length) return notes;
    return readiness
      .filter((row) => row.readiness.status === "blocked")
      .slice(0, 4)
      .map((row) => ({
        id: row.provider.id,
        title: `${row.provider.full_name} is missing ${row.readiness.missingCount} item(s)`,
        subtitle: row.readiness.missingNames.slice(0, 3).join(", "),
        link: `/providers/${row.provider.id}/readiness`,
        priority: "high",
        days: row.readiness.daysMissing,
      }));
  }, [notifications, readiness]);

  const staleApps = scopedApps
    .map((app) => ({ app, days: applicationStaleness(app) }))
    .filter((row) => staleTone(row.days) === "red")
    .sort((a, b) => b.days - a.days)
    .slice(0, 4);

  const waiting = scopedApps.filter(
    (app) => app.status === "pending" && app.needs_medicare_first && app.needs_medicare_first !== "no",
  );

  const practiceRows = usePracticeRows(chartApps, providers, practices);

  if (data.loading) {
    return (
      <>
        <PageHeader title="Dashboard" description="Readiness, requests and payer applications across every practice." />
        <PageSkeleton rows={6} />
      </>
    );
  }

  const filterOptions = {
    practices,
    providers,
    payers,
    reps: REP_LIST,
    states: STATES,
  };

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Dashboard"
        description="Readiness, requests and payer applications across every practice."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/reports">Reports</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/readiness">
                Review readiness
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </>
        }
      >
        <Filters
          fields={["practice", "rep", "state", "payer"]}
          value={filters}
          onChange={setFilters}
          options={filterOptions}
        />
      </PageHeader>

      {role === "admin" || role === "manager" || role === "rep" ? <PracticeReportSummary applications={reportApps} filtered={Object.values(filters).some(Boolean)} /> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label="Good to go"
          value={goodToGo}
          hint={`of ${scopedProviders.length} active providers`}
          tone="success"
          icon={CheckCircle2}
        />
        <KpiCard
          label="Blocked"
          value={blocked}
          hint="missing documents or portals"
          tone="danger"
          icon={AlertTriangle}
        />
        <KpiCard label="Open applications" value={effectiveOpen} hint={`${effectiveTotal} in total`} tone="info" icon={FileCheck2} />
        <KpiCard label="Awaiting approval" value={effectiveAwaiting} hint="submitted, incl. in process" tone="warning" icon={Clock} />
        <KpiCard
          label="Overdue follow-ups"
          value={overdueFollowups.length}
          hint="past the next follow-up date"
          tone="danger"
          icon={ClipboardCheck}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-4" title="Provider readiness" description="Calculated from live checklists">
          <DonutChart
            data={[
              { name: "Good to go", value: goodToGo, color: "#059669" },
              { name: "Blocked", value: blocked, color: "#DC2626" },
              {
                name: "Intake pending",
                value: Math.max(0, scopedProviders.length - goodToGo - blocked),
                color: "#CBD5E1",
              },
            ]}
            centerValue={goodToGo}
            centerLabel="Good to go"
          />
        </SectionCard>

        <SectionCard className="lg:col-span-5" title="Status mix" description="Share of all applications in view">
          {effectiveTotal > 0 ? (
            <DonutChart
              data={Object.entries({ ...mix, submitted: (mix.submitted || 0) + (mix.in_process || 0), in_process: 0 })
                .filter(([, value]) => value > 0)
                .map(([status, value]) => ({
                  name: STATUS_LABELS[status] || status,
                  value,
                  color: STATUS_COLORS[status],
                }))}
              centerValue={`${Math.round(((mix.approved || 0) / effectiveTotal) * 100)}%`}
              centerLabel="Approved"
            />
          ) : (
            <EmptyState title="No applications yet" description="Start from a provider's credentialing tab." />
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-3"
          title="Needs attention today"
          action={
            <Link to="/notifications" className="text-xs font-medium text-primary hover:underline">
              All
            </Link>
          }
          noPadding
        >
          {attention.length ? (
            <ul className="divide-y divide-border">
              {attention.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={item.link || "/notifications"} className="min-w-0 truncate text-[13px] font-medium text-foreground hover:text-primary">
                      {item.title}
                    </Link>
                    {item.priority === "high" ? <PriorityFlag priority="high" label={item.days ? `${item.days}d` : "High"} /> : null}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{item.subtitle}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title="Nothing needs attention" description="Every provider is ready and every follow-up is current." />
          )}
        </SectionCard>
      </div>

      <JourneySection apps={chartApps} />

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <PracticeChartCard className="lg:col-span-7" rows={practiceRows} />

        <SectionCard className="lg:col-span-5" title="Request funnel" description="Documents and portals">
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
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(funnel[step.key] / total) * 100}%`, background: step.color }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 rounded-lg bg-secondary p-3">
            <p className="text-[11px] text-muted-foreground">Missing items by type</p>
            <div className="mt-1.5 space-y-1">
              {missingByCategory(scopedChecklist)
                .slice(0, 3)
                .map((row) => (
                  <div key={row.name} className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">{row.name}</span>
                    <span className="font-medium text-foreground">{row.value}</span>
                  </div>
                ))}
              {missingByCategory(scopedChecklist).length === 0 ? (
                <p className="text-[11px] text-emerald-600">No missing documents</p>
              ) : null}
            </div>
          </div>
        </SectionCard>
      </div>

      <PracticeTableCard rows={practiceRows} />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Applications waiting on Medicare / Medicaid" description="Dependency-linked records">
          {waiting.length ? (
            <ul className="divide-y divide-border text-sm">
              {waiting.map((app) => {
                const provider = providers.find((item) => item.id === app.provider_id);
                return (
                  <li key={app.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{provider?.full_name}</p>
                      <p className="text-[11px] text-muted-foreground">{app.payer_name}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium capitalize text-amber-700">
                      Waiting on {app.needs_medicare_first}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No dependencies" description="No application is waiting on a Medicare or Medicaid approval." />
          )}
        </SectionCard>

        <PayerCard apps={chartApps} />
      </div>

      <FixPriorityCard apps={scopedApps} providers={providers} practices={practices} canAssign={role === "admin" || role === "manager"} />

      {staleApps.length ? (
        <SectionCard className="mt-4" title="Stale applications" description="No work logged for 10+ days" noPadding>
          <ul className="divide-y divide-border">
            {staleApps.map(({ app, days }) => {
              const provider = providers.find((item) => item.id === app.provider_id);
              return (
                <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {provider?.full_name} · {app.payer_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {(app.assigned_rep_emails || []).join(", ") || "Unassigned"} · last worked {formatDate(app.last_worked_date || app.submitted_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityFlag priority="high" label={`${days} days stale`} />
                    <StatusBadge status={app.status} />
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      ) : null}

      <div className="mt-4 card-surface flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
            <Users className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-foreground">Provider intake lives in LinxMD</p>
            <p className="text-[11px] text-muted-foreground">
              Sync checklist items and selected insurances, or add a provider manually.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status="good_to_go" label={`${scopedProviders.length} providers tracked`} />
          <Button variant="outline" size="sm" asChild>
            <Link to="/providers">View providers</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}