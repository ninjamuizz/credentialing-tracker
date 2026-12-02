import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import FileUpload from "@/components/shared/FileUpload";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { importCredentialingGridFn } from "@/lib/server-fns";
import { downloadCsv } from "@/lib/utils";

const FROM_FILE = "__fromfile__";

const TEMPLATE_ROWS = [
  ["Payer", "Provider Name", "Status", "Submission Date", "Turnaround Time", "Remarks", "Follow-up Date & Remarks"],
  ["Aetna", "Dr. Jamie Faraone", "Approved", "2026-09-21", "30", "Approved via portal", "10/15/2026 confirmed"],
  ["Cigna", "Dr. Jamie Faraone", "In process", "2026-08-24", "60", "Submitted online", ""],
  ["Molina Healthcare", "Dr. Jamie Faraone", "Panel Closed", "2026-08-24", "", "Panel is closed", ""],
];

export default function ImportCredentialingGridCard() {
  const data = useTracker();
  const run = useServerFn(importCredentialingGridFn);
  const [practiceId, setPracticeId] = useState(FROM_FILE);
  const [file, setFile] = useState({ file_url: "", file_name: "" });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const start = async () => {
    if (!file.file_url) {
      toast.error("Upload the credentialing grid file first.");
      return;
    }
    setBusy(true);
    setReport(null);
    try {
      const result = await run({
        data: { fileUrl: file.file_url, practiceId: practiceId === FROM_FILE ? undefined : practiceId },
      });
      setReport(result);
      if (result.ok) {
        await data.refresh();
        toast.success(
          `Imported ${result.counts.rows} rows for ${result.practice?.name || "the practice"}.`,
        );
      } else {
        toast.error(result.error || "Import failed.");
      }
    } catch (e) {
      toast.error(e.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="Import a credentialing status grid"
      description="Upload the updated status Excel (Cred Updates, Panel Closed, Approved sheets) for one practice. Application statuses, follow-ups and approvals flow straight into the dashboard, provider pages, credentialing board and reports."
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Practice</Label>
            <Select value={practiceId} onValueChange={setPracticeId}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={FROM_FILE}>Use practice name from file</SelectItem>
                {data.practices.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Pick the practice this grid belongs to, or leave it to read the name from the file (a new practice is
              created if the name is new).
            </p>
          </div>
          <div>
            <Label className="text-xs">Grid file</Label>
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
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={start} disabled={busy || !file.file_url}>
            {busy ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
            )}
            {busy ? "Reading the file…" : "Read and import"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadCsv("credentialing-status-template.csv", TEMPLATE_ROWS)}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download template
          </Button>
        </div>

        {report?.ok ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Applications created", value: report.counts.createdApplications },
                { label: "Applications updated", value: report.counts.updatedApplications },
                { label: "Follow-ups logged", value: report.counts.createdFollowups },
                { label: "Providers added", value: report.counts.createdProviders },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-border p-2.5">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                  <p className="mt-0.5 text-lg font-semibold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>
            {report.practice ? (
              <p className="text-[11px] text-muted-foreground">
                Applied to <span className="font-medium text-foreground">{report.practice.name}</span>.
              </p>
            ) : null}
            <div className="max-h-[240px] overflow-y-auto rounded-lg border border-border scrollbar-thin">
              <ul className="divide-y divide-border">
                {report.changes.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 px-3 py-2 text-[11px]">
                    <span
                      className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                        c.type.includes("created")
                          ? "bg-emerald-500"
                          : c.type === "skipped"
                            ? "bg-primary"
                            : "bg-amber-500"
                      }`}
                    />
                    <span className="text-muted-foreground">
                      <span className="capitalize text-foreground">{c.type.replace(/_/g, " ")}</span> · {c.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : report ? (
          <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] text-red-800">{report.error}</p>
        ) : null}
      </div>
    </SectionCard>
  );
}