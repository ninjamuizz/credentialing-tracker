import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileDown, FileSpreadsheet, Loader2 } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import { Button } from "@/components/ui/button";
import PendingReportTable from "@/components/reports/PendingReportTable";
import DownloadLog, { DOWNLOAD_LOG_KEY } from "@/components/reports/DownloadLog";
import { useTracker } from "@/lib/TrackerContext";
import { buildPendingReport, downloadPendingCsv } from "@/lib/pending-report";
import { buildPendingReportPdf } from "@/lib/pending-report-pdf";
import { requireManagerPage } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/pending-report")({
  beforeLoad: requireManagerPage,
  ssr: false,
  head: () => ({ meta: [{ title: "Pending report · Credentialing Tracker" }] }),
  component: PendingReportPage,
});

function PendingReportPage() {
  const { applications, providers, practices, loading, logAudit } = useTracker();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => buildPendingReport({ applications, providers, practices }), [applications, providers, practices]);

  const download = async (kind) => {
    const now = new Date();
    if (kind === "pdf") { setBusy(true); await buildPendingReportPdf(rows, now).finally(() => setBusy(false)); }
    else downloadPendingCsv(rows, now);
    await logAudit("export", "PendingReport", "", `Downloaded the pending report (${kind.toUpperCase()}): ${rows.length} pending applications`);
    queryClient.invalidateQueries({ queryKey: DOWNLOAD_LOG_KEY });
  };

  if (loading) return <PageSkeleton />;
  return (
    <div>
      <PageHeader title="Pending report" description="Every pending application with its provider, practice, payer and reason, up to today."
        actions={<>
          <Button size="sm" variant="outline" onClick={() => download("csv")} disabled={!rows.length}><FileSpreadsheet /> Download CSV</Button>
          <Button size="sm" onClick={() => download("pdf")} disabled={busy || !rows.length}>{busy ? <Loader2 className="animate-spin" /> : <FileDown />} Download PDF</Button>
        </>} />
      <PendingReportTable rows={rows} />
      <div className="mt-4"><DownloadLog entity="PendingReport" /></div>
    </div>
  );
}