import { useMemo } from "react";
import SectionCard from "@/components/shared/SectionCard";
import JourneyChart from "@/components/dashboard/JourneyChart";
import JourneySummary from "@/components/dashboard/JourneySummary";
import BlockerChart from "@/components/dashboard/BlockerChart";
import AgingChart from "@/components/dashboard/AgingChart";
import EmptyState from "@/components/shared/EmptyState";
import { agingDistribution, blockerBreakdown, journey, snapshot } from "@/lib/analytics";

export default function JourneySection({ apps }) {
  const path = useMemo(() => journey(apps), [apps]);
  const snap = useMemo(() => snapshot(apps), [apps]);
  const blockers = useMemo(() => blockerBreakdown(apps), [apps]);
  const aging = useMemo(() => agingDistribution(apps), [apps]);

  return (
    <>
      <SectionCard className="mt-4" title="Where we were, where we are, where we will be"
        description={`Monthly submissions and approvals, then expected approvals from applications with the payer (avg ${path.avgTurnaround} days to approval)`}>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8"><JourneyChart months={path.months} /></div>
          <div className="lg:col-span-4"><JourneySummary snap={snap} journey={path} /></div>
        </div>
      </SectionCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-7" title="Why applications are not approved yet" description="Open applications grouped by the latest remarks and follow-up notes, colored by who has to act">
          {blockers.length ? <BlockerChart rows={blockers} /> : <EmptyState title="No open applications" />}
        </SectionCard>
        <SectionCard className="lg:col-span-5" title="How long applications have been open" description="Days since submission, the older the darker">
          <AgingChart rows={aging} />
        </SectionCard>
      </div>
    </>
  );
}