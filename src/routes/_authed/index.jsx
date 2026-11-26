import { createFileRoute, Link } from "@tanstack/react-router";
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
import DonutChart from "@/components/charts/DonutChart";
import BarChartCard from "@/components/charts/BarChartCard";
import TrendChart from "@/components/charts/TrendChart";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Dashboard · Credentialing Tracker" }] }),
  component: DashboardPage,
});

// Local preview data — replaced by live records once the data layer is wired.
const PREVIEW = {
  readiness: [
    { name: "Good to go", value: 12, color: "#059669" },
    { name: "Blocked", value: 6, color: "#DC2626" },
  ],
  statuses: [
    { name: "Not started", value: 6, color: "#94A3B8" },
    { name: "Submitted", value: 8, color: "#2563EB" },
    { name: "In process", value: 11, color: "#D97706" },
    { name: "Pending", value: 5, color: "#EA580C" },
    { name: "Approved", value: 9, color: "#059669" },
    { name: "Panel closed", value: 3, color: "#9CA3AF" },
  ],
  trend: [
    { label: "Aug", submissions: 18, approvals: 9 },
    { label: "Sep", submissions: 24, approvals: 12 },
    { label: "Oct", submissions: 31, approvals: 15 },
    { label: "Nov", submissions: 27, approvals: 18 },
  ],
  funnel: [
    { name: "Sent", value: 24, color: "#2563EB" },
    { name: "Pending", value: 11, color: "#EA580C" },
    { name: "No response", value: 5, color: "#DC2626" },
    { name: "Received", value: 18, color: "#059669" },
  ],
  turnaround: [
    { name: "Aetna", value: 42 },
    { name: "Cigna", value: 55 },
    { name: "Optum / UHC", value: 38 },
    { name: "Molina", value: 61 },
    { name: "Tufts", value: 47 },
  ],
  reps: [
    { name: "Umair", value: 18 },
    { name: "Laraib", value: 22 },
    { name: "Naba Majeed", value: 14 },
  ],
  attention: [
    {
      provider: "Martha Kemuma",
      practice: "Premier Woundcare LLC",
      missing: "Malpractice insurance (COI), Voided check",
      days: 5,
    },
    {
      provider: "Haydee Docasar MD",
      practice: "Wellness Diversity LLC",
      missing: "CAQH portal access",
      days: 3,
    },
    {
      provider: "Elizabeth Norman MSW",
      practice: "Psychiatric Consultants Wellness of Atlanta",
      missing: "Board certification, W-9",
      days: 8,
    },
  ],
};

function DashboardPage() {
  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Dashboard"
        description="Readiness, requests and payer applications across every practice."
        badge={
          <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Preview data
          </span>
        }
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
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label="Good to go" value="12" hint="of 18 active providers" tone="success" icon={CheckCircle2} />
        <KpiCard label="Blocked" value="6" hint="missing documents or portals" tone="danger" icon={AlertTriangle} />
        <KpiCard label="Open applications" value="34" hint="across 9 payers" tone="info" icon={FileCheck2} />
        <KpiCard label="Awaiting approval" value="9" hint="submitted or in process" tone="warning" icon={Clock} />
        <KpiCard label="Overdue follow-ups" value="4" hint="past next follow-up date" tone="danger" icon={ClipboardCheck} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <SectionCard
          className="lg:col-span-4"
          title="Provider readiness"
          description="Live from checklist and portal requirements"
        >
          <DonutChart data={PREVIEW.readiness} centerValue="12" centerLabel="Good to go" />
        </SectionCard>

        <SectionCard className="lg:col-span-5" title="Applications by status" description="All payers and states">
          <BarChartCard data={PREVIEW.statuses} colorByPoint layout="vertical" height={210} />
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
          <ul className="divide-y divide-border">
            {PREVIEW.attention.map((item) => (
              <li key={item.provider} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-medium text-foreground">{item.provider}</p>
                  <PriorityFlag priority="high" label={`${item.days}d`} />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.practice}</p>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                  Missing: {item.missing}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-8" title="Submissions & approvals" description="Last four months">
          <TrendChart
            data={PREVIEW.trend}
            series={[
              { key: "submissions", label: "Submissions", color: "#DC2626" },
              { key: "approvals", label: "Approvals", color: "#059669" },
            ]}
          />
        </SectionCard>

        <SectionCard className="lg:col-span-4" title="Request funnel" description="Documents & portals">
          <ul className="space-y-3">
            {PREVIEW.funnel.map((step) => (
              <li key={step.name}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{step.name}</span>
                  <span className="font-semibold text-foreground">{step.value}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(step.value / 24) * 100}%`, background: step.color }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-lg bg-secondary p-3">
            <p className="text-[11px] text-muted-foreground">Average time to close a request</p>
            <p className="mt-0.5 text-lg font-semibold text-foreground">3.4 days</p>
          </div>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Average days to approval by payer" description="Feeds expected decision dates">
          <BarChartCard data={PREVIEW.turnaround} layout="vertical" height={200} />
        </SectionCard>
        <SectionCard title="Rep productivity" description="Submissions this month">
          <BarChartCard data={PREVIEW.reps} layout="vertical" height={200} color="#111827" />
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Applications waiting on Medicare / Medicaid" description="Dependency-linked records">
          <ul className="divide-y divide-border text-sm">
            {[
              { provider: "Martha Kemuma", payer: "AmeriHealth Caritas", waiting: "Medicaid (NJ)" },
              { provider: "Haydee Docasar MD", payer: "Wellcare", waiting: "Medicare" },
            ].map((row) => (
              <li key={`${row.provider}-${row.payer}`} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">{row.provider}</p>
                  <p className="text-[11px] text-muted-foreground">{row.payer}</p>
                </div>
                <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                  Waiting on {row.waiting}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Top pending reasons" description="Why applications are parked">
          <ul className="space-y-3">
            {[
              { reason: "Missing malpractice COI", value: 6 },
              { reason: "Awaiting Medicaid approval", value: 4 },
              { reason: "Payer requested corrected W-9", value: 3 },
              { reason: "CAQH attestation expired", value: 2 },
            ].map((row) => (
              <li key={row.reason}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{row.reason}</span>
                  <span className="font-semibold text-foreground">{row.value}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(row.value / 6) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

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
        <div className="flex gap-2">
          <StatusBadge status="good_to_go" label="18 providers tracked" />
          <Button variant="outline" size="sm" asChild>
            <Link to="/providers">View providers</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}