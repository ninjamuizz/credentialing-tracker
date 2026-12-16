import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import KpiCard from "@/components/shared/KpiCard";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { buildPracticeReport } from "@/lib/practice-report";

export default function PracticeReportSummary({ applications, filtered }) {
  const { providers, practices } = useTracker();
  const isRep = useAppRole() === "rep";
  const rows = useMemo(() => buildPracticeReport({ applications, providers, practices }), [applications, providers, practices]);
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);

  return (
    <section className="mb-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Practice report</h2>
          <p className="text-xs text-muted-foreground">
            {filtered ? "Live figures up to today for the selected filters." : "Live figures up to today across every practice."}
          </p>
        </div>
        {isRep ? null : (
          <Button size="sm" asChild>
            <Link to="/practice-report">Open report<ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link>
          </Button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Applications" value={sum("total")} />
        <KpiCard label="Submitted" value={sum("submitted")} hint="includes in process (under review)" />
        <KpiCard label="Approved" value={sum("approved")} tone="success" />
        <KpiCard label="Pending" value={sum("pending")} tone="danger" />
        <KpiCard label="Panel closed" value={sum("panelClosed")} hint={`${sum("closedByNote")} from pending notes, re-check in 6 months`} />
      </div>
    </section>
  );
}