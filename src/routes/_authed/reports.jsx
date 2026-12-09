import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import Filters from "@/components/shared/Filters";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import ExportMenu from "@/components/shared/ExportMenu";
import StatusReportButton from "@/components/reports/StatusReportButton";
import DonutChart from "@/components/charts/DonutChart";
import TrendChart from "@/components/charts/TrendChart";
import BarChartCard from "@/components/charts/BarChartCard";
import { useTracker } from "@/lib/TrackerContext";
import {
  approvalRateByPayer,
  billingRows,
  daysSince,
  formatDate,
  formatMoney,
  monthlySeries,
  payerTurnaround,
  providerReadiness,
  statusCounts,
} from "@/lib/tracker";
import { requireManagerPage } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/reports")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Reports · Credentialing Tracker" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const data = useTracker();
  const [filters, setFilters] = useState({});

  const applications = useMemo(
    () =>
      data.applications.filter((app) => {
        const provider = data.providers.find((item) => item.id === app.provider_id);
        if (filters.practice && provider?.practice_id !== filters.practice) return false;
        if (filters.from && app.submitted_date && app.submitted_date < filters.from) return false;
        if (filters.to && app.submitted_date && app.submitted_date > filters.to) return false;
        return true;
      }),
    [data.applications, data.providers, filters],
  );

  const rate = data.settings?.billing_rate || 75;
  const billing = billingRows(applications, rate);
  const billingTotal = billing.reduce((sum, row) => sum + row.amount, 0);
  const counts = statusCounts(applications);

  const practiceProgress = data.practices.map((practice) => {
    const providers = data.providers.filter((provider) => provider.practice_id === practice.id);
    const readiness = providers.map((provider) => providerReadiness(provider.id, data));
    const apps = applications.filter((app) => providers.some((provider) => provider.id === app.provider_id));
    return {
      id: practice.id,
      name: practice.name,
      state: practice.state,
      providers: providers.length,
      goodToGo: readiness.filter((row) => row.status === "good_to_go").length,
      blocked: readiness.filter((row) => row.status === "blocked").length,
      applications: apps.length,
      approved: apps.filter((app) => app.status === "approved").length,
      open: apps.filter((app) => ["submitted", "in_process", "pending"].includes(app.status)).length,
    };
  });

  const aging = [
    { name: "0–15 days", min: 0, max: 15 },
    { name: "16–30 days", min: 16, max: 30 },
    { name: "31–60 days", min: 31, max: 60 },
    { name: "60+ days", min: 61, max: 10000 },
  ].map((bucket) => ({
    name: bucket.name,
    value: applications.filter((app) => {
      if (!["submitted", "in_process", "pending"].includes(app.status) || !app.submitted_date) return false;
      const days = daysSince(app.submitted_date);
      return days >= bucket.min && days <= bucket.max;
    }).length,
  }));

  const repEmails = [...new Set(applications.flatMap((app) => app.assigned_rep_emails || []))].sort();
  const reps = repEmails.map((rep) => {
    const mine = applications.filter((app) => (app.assigned_rep_emails || []).includes(rep));
    return {
      rep,
      submissions: mine.filter((app) => app.submitted_date && daysSince(app.submitted_date) <= 31).length,
      approved: mine.filter((app) => app.status === "approved").length,
      open: mine.filter((app) => ["submitted", "in_process", "pending"].includes(app.status)).length,
      pending: mine.filter((app) => app.status === "pending").length,
    };
  });

  if (data.loading) {
    return (
      <>
        <PageHeader title="Reports" description="Billing, client progress, aging and productivity." />
        <PageSkeleton rows={6} />
      </>
    );
  }

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Reports"
        description="Every number is calculated live from the tracker records."
        actions={
          <>
          <StatusReportButton applications={applications} providers={data.providers} practices={data.practices} />
          <ExportMenu
            filename="monthly-billing"
            title="Monthly billing"
            columns={[
              { header: "Month", value: (row) => row.month },
              { header: "Payer", value: (row) => row.payer },
              { header: "Applications", value: (row) => row.applications },
              { header: "Amount", value: (row) => row.amount },
            ]}
            rows={billing}
          />
          </>
        }
      >
        <Filters fields={["practice", "from", "to"]} value={filters} onChange={setFilters} options={{ practices: data.practices }} />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Applications" value={applications.length} hint="in range" />
        <KpiCard label="Approved" value={counts.approved || 0} tone="success" hint="all time in range" />
        <KpiCard label="Billed this range" value={formatMoney(billingTotal)} tone="danger" hint={`${formatMoney(rate)} per payer, first submission`} />
        <KpiCard label="Pending" value={counts.pending || 0} tone="warning" hint="parked applications" />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard
          className="lg:col-span-7"
          title="Monthly billing"
          description={`${formatMoney(rate)} per payer, charged once when first submitted`}
          noPadding
        >
          <DataTable
            compact
            className="rounded-none border-0"
            columns={[
              { key: "month", header: "Month" },
              { key: "payer", header: "Payer" },
              { key: "applications", header: "Applications" },
              { key: "amount", header: "Amount", render: (row) => formatMoney(row.amount) },
            ]}
            rows={billing}
            empty={<EmptyState title="No billing yet" description="Billing starts with the first submission." />}
          />
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
            <span className="font-medium text-foreground">Total</span>
            <span className="font-semibold text-foreground">{formatMoney(billingTotal)}</span>
          </div>
        </SectionCard>

        <SectionCard className="lg:col-span-5" title="Client progress" description="Per practice" noPadding>
          <DataTable
            compact
            className="rounded-none border-0"
            columns={[
              { key: "name", header: "Practice", render: (row) => <span className="text-[12px] font-medium">{row.name}</span> },
              { key: "providers", header: "Prov." },
              { key: "goodToGo", header: "Ready" },
              { key: "applications", header: "Apps" },
              { key: "approved", header: "Approved" },
            ]}
            rows={practiceProgress}
          />
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <SectionCard title="Application aging" description="Open applications by days since submission">
          {applications.length ? <BarChartCard data={aging} layout="vertical" height={200} color="#D97706" /> : <EmptyState title="No open applications" />}
        </SectionCard>
        <SectionCard title="Status mix" description="All applications in range">
          <DonutChart
            data={Object.entries(counts).map(([status, value]) => ({
              name: status.replace(/_/g, " "),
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
                          : "#94A3B8",
            }))}
            centerLabel="applications"
          />
        </SectionCard>
        <SectionCard title="Submissions & approvals" description="Last six months">
          <TrendChart
            data={monthlySeries(applications)}
            height={200}
            series={[
              { key: "submissions", label: "Submissions", color: "#DC2626" },
              { key: "approvals", label: "Approvals", color: "#059669" },
            ]}
          />
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Rep productivity" description="Submissions in the last 31 days" noPadding>
          <DataTable
            compact
            className="rounded-none border-0"
            columns={[
              { key: "rep", header: "Rep", render: (row) => <span className="text-[13px] font-medium">{row.rep}</span> },
              { key: "submissions", header: "Submissions" },
              { key: "approved", header: "Approved" },
              { key: "open", header: "Open" },
              { key: "pending", header: "Pending" },
            ]}
            rows={reps}
          />
        </SectionCard>

        <SectionCard title="Approvals by payer" description="Approval rate and average days" noPadding>
          <DataTable
            compact
            className="rounded-none border-0"
            columns={[
              { key: "name", header: "Payer" },
              { key: "rate", header: "Approval rate", render: (row) => `${row.rate}%` },
              { key: "days", header: "Avg days", render: (row) => (row.days ? `${row.days}d` : "Not set") },
            ]}
            rows={approvalRateByPayer(applications).map((row) => ({
              ...row,
              rate: row.value,
              days: payerTurnaround(applications).find((item) => item.name === row.name)?.value || null,
            }))}
            empty={<EmptyState title="No decisions yet" description="Approval rates appear once applications are approved or denied." />}
          />
        </SectionCard>
      </div>
    </div>
  );
}