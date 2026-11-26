import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { CHECKLIST_TEMPLATE, REP_LIST, STATES } from "@/lib/constants";
import { todayISO } from "@/lib/tracker";

const EMPTY = {
  practiceId: "",
  newPracticeName: "",
  fullName: "",
  credentials: "",
  specialty: "",
  npi: "",
  caqh: "",
  email: "",
  phone: "",
  state: "",
  rep: "",
  checklistText: "",
  useTemplate: true,
};

export default function ManualProviderCard() {
  const data = useTracker();
  const [form, setForm] = useState(EMPTY);
  const [payers, setPayers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const togglePayer = (name) =>
    setPayers((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));

  const parsedItems = () =>
    form.checklistText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, category] = line.split("|").map((part) => part.trim());
        return { label, category: category || "Payer specific" };
      })
      .filter((item) => item.label);

  const submit = async () => {
    if (!form.fullName.trim()) {
      toast.error("Provider name is required.");
      return;
    }
    if (!form.practiceId && !form.newPracticeName.trim()) {
      toast.error("Choose a practice or type a new one.");
      return;
    }
    setBusy(true);
    try {
      let practiceId = form.practiceId;
      if (!practiceId) {
        const practice = await base44.entities.Practice.create({
          name: form.newPracticeName.trim(),
          state: form.state,
          contact_name: form.fullName,
          email: form.email,
          phone: form.phone,
        });
        practiceId = practice.id;
      }

      const provider = await base44.entities.Provider.create({
        practice_id: practiceId,
        full_name: form.fullName.trim(),
        credentials: form.credentials,
        specialty: form.specialty,
        npi: form.npi,
        caqh_id: form.caqh,
        email: form.email,
        phone: form.phone,
        states: form.state ? [form.state] : [],
        assigned_rep: form.rep,
        intake_status: "manual",
        active: true,
      });

      await base44.entities.PortalRequirement.create({
        provider_id: provider.id,
        portal_name: "CAQH ProView",
        required_by_payers: payers,
        state: "required_not_available",
        notes: "Created automatically for every provider.",
        flagged_date: todayISO(),
      });

      if (payers.length) {
        await base44.entities.ProviderPayerTarget.bulkCreate(
          payers.map((name) => ({
            provider_id: provider.id,
            payer_id: data.payers.find((payer) => payer.name === name)?.id || "",
            payer_name: name,
            state: form.state,
            line_of_business: (() => {
              const type = data.payers.find((payer) => payer.name === name)?.type;
              return type === "Medicare" ? "Medicare" : type === "Medicaid" ? "Medicaid" : "Commercial";
            })(),
            source: "manual",
          })),
        );
      }

      const items = parsedItems();
      const templateItems = form.useTemplate
        ? CHECKLIST_TEMPLATE.filter((item) => {
            if (item.scope === "all") return true;
            const types = payers.map((name) => data.payers.find((payer) => payer.name === name)?.type);
            if (item.scope === "commercial") return types.some((type) => type === "Commercial" || type === "Medicare Advantage");
            if (item.scope === "medicaid") return types.includes("Medicaid");
            if (item.scope === "medicare") return types.includes("Medicare");
            return true;
          })
        : [];

      const rows = [...templateItems.map((item) => ({ label: item.label, category: item.category })), ...items];
      if (rows.length) {
        await base44.entities.ChecklistItem.bulkCreate(
          rows.map((item) => ({
            provider_id: provider.id,
            label: item.label,
            category: item.category,
            required_by_payers: payers,
            state: "missing",
            source: "manual",
            flagged_date: todayISO(),
          })),
        );
      }

      await data.logAudit("create", "Provider", provider.id, `Added provider ${provider.full_name} manually`);
      await data.refresh();
      setReport({ provider: provider.full_name, items: rows.length, payers: payers.length });
      setForm(EMPTY);
      setPayers([]);
      toast.success("Provider added. Missing items now raise alerts.");
    } catch {
      toast.error("Could not add the provider.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="Add a provider manually"
      description="The fallback when LinxMD has not created the profile yet. Paste the checklist, or apply the standard one."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs">Practice</Label>
          <Select value={form.practiceId || "new"} onValueChange={(value) => set("practiceId", value === "new" ? "" : value)}>
            <SelectTrigger className="mt-1.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">+ New practice</SelectItem>
              {data.practices.map((practice) => (
                <SelectItem key={practice.id} value={practice.id}>
                  {practice.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">New practice name</Label>
          <Input value={form.newPracticeName} onChange={(event) => set("newPracticeName", event.target.value)} disabled={Boolean(form.practiceId)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Provider full name</Label>
          <Input value={form.fullName} onChange={(event) => set("fullName", event.target.value)} className="mt-1.5" placeholder="Martha Kemuma" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">Credentials</Label>
            <Input value={form.credentials} onChange={(event) => set("credentials", event.target.value)} className="mt-1.5" placeholder="FNP" />
          </div>
          <div>
            <Label className="text-xs">State</Label>
            <Select value={form.state || "none"} onValueChange={(value) => set("state", value === "none" ? "" : value)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {STATES.map((state) => (
                  <SelectItem key={state} value={state}>
                    {state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label className="text-xs">Specialty</Label>
          <Input value={form.specialty} onChange={(event) => set("specialty", event.target.value)} className="mt-1.5" placeholder="Wound care" />
        </div>
        <div>
          <Label className="text-xs">Assigned rep</Label>
          <Select value={form.rep || "none"} onValueChange={(value) => set("rep", value === "none" ? "" : value)}>
            <SelectTrigger className="mt-1.5">
              <SelectValue placeholder="Rep" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Unassigned</SelectItem>
              {REP_LIST.map((rep) => (
                <SelectItem key={rep} value={rep}>
                  {rep}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Individual NPI</Label>
          <Input value={form.npi} onChange={(event) => set("npi", event.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">CAQH ID</Label>
          <Input value={form.caqh} onChange={(event) => set("caqh", event.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Email</Label>
          <Input type="email" value={form.email} onChange={(event) => set("email", event.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Phone</Label>
          <Input value={form.phone} onChange={(event) => set("phone", event.target.value)} className="mt-1.5" />
        </div>
      </div>

      <div className="mt-3">
        <Label className="text-xs">Insurances selected on intake</Label>
        <div className="mt-1.5 max-h-[160px] overflow-y-auto rounded-lg border border-border p-2 scrollbar-thin">
          <div className="grid gap-1 sm:grid-cols-2">
            {data.payers.map((payer) => (
              <label key={payer.id} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-[11px] hover:bg-secondary">
                <Checkbox checked={payers.includes(payer.name)} onCheckedChange={() => togglePayer(payer.name)} />
                <span className="truncate text-foreground">{payer.name}</span>
                <span className="ml-auto text-[10px] text-muted-foreground">{payer.type}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center gap-2">
          <Checkbox checked={form.useTemplate} onCheckedChange={(value) => set("useTemplate", Boolean(value))} />
          <Label className="text-xs">Apply the standard checklist (required by the selected insurances)</Label>
        </div>
        <Label className="mt-2 block text-xs">Paste additional checklist items</Label>
        <Textarea
          value={form.checklistText}
          onChange={(event) => set("checklistText", event.target.value)}
          placeholder={"One per line: Label | Category\nMalpractice insurance (COI) | Malpractice\nState medical licence | Licence"}
          className="mt-1.5 min-h-[80px] font-mono text-[11px]"
        />
      </div>

      <Button size="sm" className="mt-3" onClick={submit} disabled={busy}>
        <Plus className="mr-1.5 h-3.5 w-3.5" />
        {busy ? "Adding…" : "Add provider"}
      </Button>

      {report ? (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-800">
          {report.provider} added with {report.items} checklist items and {report.payers} insurance(s). CAQH was created
          automatically as required.
        </p>
      ) : null}
    </SectionCard>
  );
}