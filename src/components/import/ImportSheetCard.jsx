import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import FileUpload from "@/components/shared/FileUpload";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { importTrackerSheet } from "@/lib/server-fns";
import { useTracker } from "@/lib/TrackerContext";

export default function ImportSheetCard() {
  const data = useTracker();
  const run = useServerFn(importTrackerSheet);
  const [kind, setKind] = useState("tracker");
  const [file, setFile] = useState({ file_url: "", file_name: "" });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const start = async () => {
    if (!file.file_url) {
      toast.error("Upload the Excel or CSV file first.");
      return;
    }
    setBusy(true);
    setReport(null);
    try {
      const result = await run({ data: { fileUrl: file.file_url, kind } });
      setReport(result);
      if (result.ok) {
        await data.refresh();
        toast.success(`Imported ${result.counts.rows} rows.`);
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("The import failed. Check the file and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="Import the old Excel tracker"
      description="Reads the Credentialing Tracker or Submissions sheet, cleans duplicates and reports every change."
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <div>
          <Label className="text-xs">File</Label>
          <div className="mt-1.5">
            <FileUpload
              value={file.file_url}
              fileName={file.file_name}
              onChange={setFile}
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              hint=".xlsx, .xls or .csv · stored privately"
              compact
            />
          </div>
        </div>
        <div>
          <Label className="text-xs">Sheet</Label>
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger className="mt-1.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tracker">Credentialing Tracker</SelectItem>
              <SelectItem value="submissions">Submissions tracker</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button size="sm" className="mt-3" onClick={start} disabled={busy}>
        {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />}
        {busy ? "Reading the file…" : "Read and import"}
      </Button>

      {report ? (
        <div className="mt-4 space-y-2">
          {report.ok ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Practices created", value: report.counts.createdPractices },
                  { label: "Providers created", value: report.counts.createdProviders },
                  { label: "Applications", value: report.counts.createdApplications },
                  { label: "Skipped", value: report.counts.skipped },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-border p-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{stat.label}</p>
                    <p className="mt-0.5 text-lg font-semibold text-foreground">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="max-h-[240px] overflow-y-auto rounded-lg border border-border scrollbar-thin">
                <ul className="divide-y divide-border">
                  {report.changes.map((change, index) => (
                    <li key={index} className="flex items-start gap-2 px-3 py-2 text-[11px]">
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                          change.type.includes("created")
                            ? "bg-emerald-500"
                            : change.type === "skipped"
                              ? "bg-primary"
                              : "bg-amber-500"
                        }`}
                      />
                      <span className="text-muted-foreground">
                        <span className="capitalize text-foreground">{change.type.replace(/_/g, " ")}</span> · {change.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] text-red-800">{report.error}</p>
          )}
        </div>
      ) : null}
    </SectionCard>
  );
}