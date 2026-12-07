import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Info } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTracker } from "@/lib/TrackerContext";
import { formatDate } from "@/lib/tracker";

const REQUIRED_ENDPOINTS = [
  "GET provider profile by LinxMD provider ID",
  "GET intake checklist and uploaded documents",
  "GET selected insurances (payer, state, line of business)",
  "Webhook: intake submitted",
  "OAuth or API key header format",
];

export default function IntegrationsPanel() {
  const data = useTracker();
  const [form, setForm] = useState({ linxmd_base_url: "", linxmd_intake_link: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data.settings) return;
    setForm({
      linxmd_base_url: data.settings.linxmd_base_url || "https://mylinxmd.com",
      linxmd_intake_link: data.settings.linxmd_intake_link || "",
    });
  }, [data.settings]);

  const save = async () => {
    setBusy(true);
    if (data.settings?.id) {
      await data.update("AppSettings", data.settings.id, form, "Updated LinxMD settings");
    } else {
      await data.create("AppSettings", { key: "main", ...form }, "Created LinxMD settings");
    }
    setBusy(false);
    toast.success("LinxMD settings saved.");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <SectionCard className="lg:col-span-7" title="LinxMD integration" description="Intake, checklist and selected insurances from mylinxmd.com">
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Base URL</Label>
            <Input value={form.linxmd_base_url} onChange={(event) => setForm({ ...form, linxmd_base_url: event.target.value })} className="mt-1.5" />
          </div>
          <div>
            <Label className="text-xs">Provider intake link</Label>
            <Input value={form.linxmd_intake_link} onChange={(event) => setForm({ ...form, linxmd_intake_link: event.target.value })} className="mt-1.5" placeholder="https://mylinxmd.com" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">API key</p>
              <p className="mt-1 text-xs font-medium text-foreground">
                {data.settings?.linxmd_api_key_set ? "Saved" : "Not provided"}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Webhook secret</p>
              <p className="mt-1 text-xs font-medium text-foreground">
                {data.settings?.linxmd_webhook_secret_set ? "Saved" : "Not provided"}
              </p>
            </div>
          </div>
          <p className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            API keys and the webhook secret are stored as app secrets, never in this form. Until LinxMD provides them, the
            sync button explains what is missing and the manual, CSV and Excel fallbacks stay available.
          </p>
          <Button size="sm" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save integration"}
          </Button>
        </div>
      </SectionCard>

      <SectionCard className="lg:col-span-5" title="What LinxMD must provide" description="No endpoints are invented">
        <ul className="space-y-2">
          {REQUIRED_ENDPOINTS.map((item) => (
            <li key={item} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-[11px] text-muted-foreground">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-lg bg-secondary p-3 text-[11px] text-muted-foreground">
          <p className="font-medium text-foreground">Fallbacks in place</p>
          <p className="mt-1">Add a provider manually, paste a checklist, import a CSV, or load the old Excel tracker from the Import page.</p>
          {data.settings?.updated_date ? (
            <p className="mt-2">Settings last updated {formatDate(data.settings.updated_date)}.</p>
          ) : null}
        </div>
      </SectionCard>
    </div>
  );
}