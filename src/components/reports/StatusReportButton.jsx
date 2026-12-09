import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildStatusReportPdf } from "@/lib/status-report-pdf";

export default function StatusReportButton({ applications, providers, practices }) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    await buildStatusReportPdf({ applications, providers, practices }).finally(() => setBusy(false));
  };

  return (
    <Button size="sm" onClick={download} disabled={busy || !applications.length}>
      {busy ? <Loader2 className="animate-spin" /> : <FileDown />}
      Status report PDF
    </Button>
  );
}