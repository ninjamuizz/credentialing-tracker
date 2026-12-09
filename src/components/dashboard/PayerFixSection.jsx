import { useMemo } from "react";
import SectionCard from "@/components/shared/SectionCard";
import StackedBreakdown from "@/components/dashboard/StackedBreakdown";
import FixPriorityList from "@/components/dashboard/FixPriorityList";
import EmptyState from "@/components/shared/EmptyState";
import { fixPriorities, groupBreakdown } from "@/lib/analytics";

export function PayerCard({ apps }) {
  const rows = useMemo(() => groupBreakdown(apps, (app) => app.payer_name, (name) => name).slice(0, 12), [apps]);
  return (
    <SectionCard title="Top payers" description="The 12 payers with the most applications and where each stands">
      {rows.length ? <StackedBreakdown rows={rows} labelWidth={140} /> : <EmptyState title="No applications yet" />}
    </SectionCard>
  );
}

export function FixPriorityCard({ apps, providers, practices, canAssign }) {
  const rows = useMemo(() => fixPriorities(apps), [apps]);
  return (
    <SectionCard className="mt-4" title={`What we need to fix (${rows.length})`}
      description="Open applications that need action from our team or the client, oldest first. Applications sitting with the payer are left out.">
      <FixPriorityList rows={rows} providers={providers} practices={practices} canAssign={canAssign} />
    </SectionCard>
  );
}