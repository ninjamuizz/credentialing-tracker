import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileDown, Loader2 } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import KpiCard from "@/components/shared/KpiCard";
import { Button } from "@/components/ui/button";
import PracticeReportTable from "@/components/reports/PracticeReportTable";
import DownloadLog, { DOWNLOAD_LOG_KEY } from "@/components/reports/DownloadLog";
import { useTracker } from "@/lib/TrackerContext";
import { buildPracticeReport } from "@/lib/practice-report";
import { buildPracticeReportPdf } from "@/lib/practice-report-pdf";
import { requireManagerPage } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/practice-report")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Practice report · Credentialing Tracker" }] }),
  component: PracticeReportPage,
});

function PracticeReportPage() {
  const { applications, providers, practices, loading, logAudit } = useTracker();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => buildPracticeReport({ applications, providers, practices }), [applications, providers, practices]);
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);

  const download = async () => {
    setBusy(true);
    const now = new Date();
    await buildPracticeReportPdf(rows, now).finally(() => setBusy(false));
    await logAudit("export", "PracticeReport", "", `Downloaded the practice report: ${rows.length} practices, ${sum("total")} applications, ${sum("pending")} pending`);
    queryClient.invalidateQueries({ queryKey: DOWNLOAD_LOG_KEY });
  };

  if (loading) return <PageSkeleton />;
  return (
    <div>
      <PageHeader title="Practice report" description="Live figures up to today. Each download is a snapshot of everything up to the moment you download it."
        actions={<Button size="sm" onClick={download} disabled={busy || !rows.length}>{busy ? <Loader2 className="animate-spin" /> : <FileDown />} Download PDF</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Applications" value={sum("total")} />
        <KpiCard label="Submitted" value={sum("submitted")} />
        <KpiCard label="Approved" value={sum("approved")} tone="success" />
        <KpiCard label="Pending" value={sum("pending")} tone="danger" />
      </div>
      <PracticeReportTable rows={rows} />
      <div className="mt-4"><DownloadLog /></div>
    </div>
  );
}