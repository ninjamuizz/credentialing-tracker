import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, FileUp, Upload } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { importProvidersCsvFn } from "@/lib/server-fns";
import { downloadCsv } from "@/lib/utils";

const TEMPLATE_ROWS = [
  [
    "provider_name", "practice_name", "credentials", "specialty", "npi", "caqh_id", "email", "phone", "state", "rep", "payers",
    "no_of_applications", "approved", "pending", "rejected", "submitted", "suspended",
  ],
];

const HEADER_MAP = {
  practice_name: "practice_name", practice: "practice_name",
  provider_name: "provider_name", name: "provider_name", full_name: "provider_name", provider: "provider_name",
  credentials: "credentials", credential: "credentials",
  specialty: "specialty", specialties: "specialty",
  npi: "npi",
  caqh: "caqh_id", caqh_id: "caqh_id", caqhid: "caqh_id",
  email: "email",
  phone: "phone",
  state: "state", states: "state",
  rep: "rep", assigned_rep: "rep", representative: "rep",
  payers: "payers", insurances: "payers", insurance: "payers",
  no_of_applications: "no_of_applications", no_of_apps: "no_of_applications", applications: "no_of_applications", total_applications: "no_of_applications",
  approved: "approved", pending: "pending", rejected: "rejected", submitted: "submitted", suspended: "suspended",
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function toObjects(raw) {
  if (raw.length < 2) return [];
  const headers = raw[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"));
  return raw
    .slice(1)
    .map((r) => {
      const obj = {};
      headers.forEach((h, i) => {
        const key = HEADER_MAP[h];
        if (key) obj[key] = (r[i] || "").trim();
      });
      return obj;
    })
    .filter((r) => r.provider_name);
}

export default function ImportProvidersCsvCard() {
  const data = useTracker();
  const importFn = useServerFn(importProvidersCsvFn);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onFile = async (file) => {
    if (!file) return;
    setResult(null);
    const text = await file.text();
    const parsed = toObjects(parseCsv(text));
    setRows(parsed);
    setFileName(file.name);
    if (!parsed.length)
      toast.error("No provider rows found. Add a header row with a 'provider_name' column.");
  };

  const run = async () => {
    if (!rows.length) {
      toast.error("Upload a CSV with at least one provider row first.");
      return;
    }
    setBusy(true);
    try {
      const res = await importFn({ data: { rows } });
      setResult(res);
      if (res.ok) {
        toast.success(
          `Imported ${res.counts.createdProviders} provider(s) and ${res.counts.createdPractices} practice(s).`,
        );
        await data.refresh();
      } else {
        toast.error(res.error || "Import failed.");
      }
    } catch (e) {
      toast.error(e.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="Import providers from CSV"
      description="Upload a CSV with a header row. Providers and practices are matched or created, and each new provider gets CAQH, selected insurances and the standard checklist."
    >
      <div className="space-y-3">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground hover:border-primary/40">
          <FileUp className="h-5 w-5" />
          <span>{fileName || "Choose a .csv file"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <p className="text-[11px] text-muted-foreground">
          Expected columns:{" "}
          <span className="font-mono">
            provider_name, practice_name, credentials, specialty, npi, caqh_id, email, phone, state, rep, payers, no_of_applications, approved, pending, rejected, submitted, suspended
          </span>{" "}
          (payers comma-separated). Only <span className="font-medium">provider_name</span> is required; the last six
          columns capture a provider's reported application counts and feed the dashboards.
        </p>
        {rows.length > 0 ? (
          <p className="text-[11px] text-foreground">{rows.length} provider row(s) ready to import.</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={run} disabled={busy || !rows.length}>
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            {busy ? "Importing…" : `Import ${rows.length || ""} provider(s)`.trim()}
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadCsv("providers-template.csv", TEMPLATE_ROWS)}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download template
          </Button>
        </div>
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