import { useEffect, useState } from "react";
import { toast } from "sonner";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTracker } from "@/lib/TrackerContext";

export default function AutomationPanel() {
  const data = useTracker();
  const [form, setForm] = useState({
    escalation_days: 3,
    caqh_reattest_days: 120,
    billing_rate: 75,
    manager_email: "",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data.settings) return;
    setForm({
      escalation_days: data.settings.escalation_days ?? 3,
      caqh_reattest_days: data.settings.caqh_reattest_days ?? 120,
      billing_rate: data.settings.billing_rate ?? 75,
      manager_email: data.settings.manager_email || "",
    });
  }, [data.settings]);

  const save = async () => {
    setBusy(true);
    const payload = {
      escalation_days: Number(form.escalation_days),
      caqh_reattest_days: Number(form.caqh_reattest_days),
      billing_rate: Number(form.billing_rate),
      manager_email: form.manager_email,
    };
    if (data.settings?.id) {
      await data.update("AppSettings", data.settings.id, payload, "Updated automation settings");
    } else {
      await data.create("AppSettings", { key: "main", ...payload }, "Created automation settings");
    }
    setBusy(false);
    toast.success("Automation settings saved.");
  };

  return (
    <SectionCard title="Automation, escalation and billing" description="Thresholds used by reminders, alerts and invoices">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs">Escalate missing items after (days)</Label>
          <Input
            type="number"
            min="1"
            value={form.escalation_days}
            onChange={(event) => setForm({ ...form, escalation_days: event.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label className="text-xs">CAQH re-attestation cycle (days)</Label>
          <Input
            type="number"
            min="30"
            value={form.caqh_reattest_days}
            onChange={(event) => setForm({ ...form, caqh_reattest_days: event.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label className="text-xs">Billing rate per payer</Label>
          <Input
            type="number"
            min="0"
            value={form.billing_rate}
            onChange={(event) => setForm({ ...form, billing_rate: event.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label className="text-xs">Manager escalation email</Label>
          <Input
            type="email"
            value={form.manager_email}
            onChange={(event) => setForm({ ...form, manager_email: event.target.value })}
            className="mt-1.5"
            placeholder="manager@practice.com"
          />
        </div>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Daily reminders and escalations run when the dashboard or notifications page loads, and on demand from Notifications.
      </p>
      <Button size="sm" className="mt-3" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save settings"}
      </Button>
    </SectionCard>
  );
}