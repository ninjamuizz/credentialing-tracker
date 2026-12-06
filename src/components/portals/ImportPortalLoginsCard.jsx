import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import FileUpload from "@/components/shared/FileUpload";
import { Button } from "@/components/ui/button";
import { importPortalLoginsFn } from "@/lib/server-fns";
import { getVaultKey } from "@/lib/vault-key";

export default function ImportPortalLoginsCard({ onImported }) {
  const run = useServerFn(importPortalLoginsFn);
  const [file, setFile] = useState({ file_url: "", file_name: "" });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const start = async () => {
    setBusy(true);
    setReport(null);
    try {
      const result = await run({ data: { fileUrl: file.file_url, vaultKey: getVaultKey() } });
      setReport(result);
      if (!result.ok) return toast.error(result.error);
      toast.success(`Portal logins imported: ${result.counts.created} added, ${result.counts.updated} updated.`);
      onImported?.();
    } catch (error) {
      toast.error(error.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard title="Import portal logins" description="Upload the logins workbook: Group Name, Provider Name, then a Username / Password pair under each portal name. Passwords are encrypted.">
      <div className="space-y-3">
        <FileUpload value={file.file_url} fileName={file.file_name} onChange={setFile} accept=".xlsx" hint=".xlsx · stored privately" compact />
        <Button size="sm" onClick={start} disabled={busy || !file.file_url}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSpreadsheet className="h-3.5 w-3.5" />}
          {busy ? "Importing…" : "Import logins"}
        </Button>
        {report?.ok && report.unmatched.length ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
            No matching provider for: {report.unmatched.join(", ")}
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}