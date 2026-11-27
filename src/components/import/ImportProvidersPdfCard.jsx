import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FileText, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { importProvidersPdfFn } from "@/lib/server-fns";

export default function ImportProvidersPdfCard() {
  const data = useTracker();
  const importFn = useServerFn(importProvidersPdfFn);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const run = async () => {
    if (!file) {
      toast.error("Choose a PDF first.");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await importFn({ data: { fileUrl: file_uri } });
      setResult(res);
      if (res.ok) {
        toast.success(`Imported ${res.counts.createdProviders} provider(s) from the PDF.`);
        await data.refresh();
      } else {
        toast.error(res.error || "Could not read the PDF.");
      }
    } catch (e) {
      toast.error(e.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="Import providers from PDF"
      description="Upload a provider intake or checklist PDF. Provider and practice details are extracted automatically, then matched or created exactly like the CSV import."
    >
      <div className="space-y-3">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground hover:border-primary/40">
          <FileText className="h-5 w-5" />
          <span>{file?.name || "Choose a .pdf file (stored privately)"}</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
        </label>
        <p className="text-[11px] text-muted-foreground">
          Built for the LinxMD Credentialing &amp; Recredentialing Checklist: provider details, group/practice
          details and every ticked payer. Passwords and SSN are never read or stored.
        </p>
        <Button size="sm" onClick={run} disabled={busy || !file}>
          <Upload className="mr-1.5 h-3.5 w-3.5" />
          {busy ? "Extracting…" : "Extract and import"}
        </Button>
        {result?.ok ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-800">
            <p className="font-medium">Import complete</p>
            <p className="mt-1">
              {result.counts.createdProviders} provider(s), {result.counts.createdPractices} practice(s),{" "}
              {result.counts.createdTargets} insurance target(s) created. {result.counts.skipped} skipped.
            </p>
          </div>
        ) : null}
      </div>
    </SectionCard>
  );
}