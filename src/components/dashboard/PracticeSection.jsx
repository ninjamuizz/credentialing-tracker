import { useMemo } from "react";
import SectionCard from "@/components/shared/SectionCard";
import StackedBreakdown from "@/components/dashboard/StackedBreakdown";
import PracticeTable from "@/components/dashboard/PracticeTable";
import EmptyState from "@/components/shared/EmptyState";
import { groupBreakdown } from "@/lib/analytics";

export function usePracticeRows(apps, providers, practices) {
  return useMemo(() => {
    const practiceOf = Object.fromEntries(providers.map((p) => [p.id, p.practice_id]));
    const names = Object.fromEntries(practices.map((p) => [p.id, p.name]));
    return groupBreakdown(apps, (app) => practiceOf[app.provider_id], (id) => names[id] || "Unknown practice");
  }, [apps, providers, practices]);
}

export function PracticeChartCard({ rows, className }) {
  return (
    <SectionCard className={className} title="Applications by practice" description="Where each practice stands, largest first">
      {rows.length ? <StackedBreakdown rows={rows.slice(0, 15)} /> : <EmptyState title="No applications yet" />}
    </SectionCard>
  );
}

export function PracticeTableCard({ rows }) {
  return (
    <SectionCard className="mt-4" title="Practice health" description="Approval rate (closed panels excluded) and the biggest thing blocking each practice">
      {rows.length ? <PracticeTable rows={rows} /> : <EmptyState title="No applications yet" />}
    </SectionCard>
  );
}