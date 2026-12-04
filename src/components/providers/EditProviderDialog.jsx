import { useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useTracker } from "@/lib/TrackerContext";

const PROVIDER_FIELDS = [
  ["full_name", "Full name"], ["specialty", "Specialty"], ["credentials", "Credentials"],
  ["npi", "Individual NPI"], ["caqh_id", "CAQH ID"], ["linxmd_provider_id", "LinxMD provider ID"],
  ["assigned_rep", "Assigned rep"], ["email", "Email"], ["phone", "Phone"],
];

const initialForm = (provider, practice) => ({
  ...Object.fromEntries(PROVIDER_FIELDS.map(([key]) => [key, provider[key] || ""])),
  states: (provider.states || []).join(", "),
  legal_name: practice?.legal_name || "",
});

export default function EditProviderDialog({ provider, practice }) {
  const { update } = useTracker();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => initialForm(provider, practice));

  const onOpenChange = (next) => { if (next) setForm(initialForm(provider, practice)); setOpen(next); };

  const save = async (event) => {
    event.preventDefault();
    if (!form.full_name.trim()) return toast.error("Full name is required.");
    setSaving(true);
    try {
      const { legal_name, states, ...fields } = form;
      const payload = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]));
      payload.states = states.split(",").map((state) => state.trim().toUpperCase()).filter(Boolean);
      await update("Provider", provider.id, payload, `Edited details for ${payload.full_name}`);
      if (practice && legal_name.trim() !== (practice.legal_name || "")) {
        await update("Practice", practice.id, { legal_name: legal_name.trim() }, `Edited legal name for ${practice.name}`);
      }
      toast.success("Provider details saved.");
      setOpen(false);
    } catch (error) {
      toast.error(error.message || "Could not save the details.");
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label) => (
    <label key={key} className="block text-xs text-muted-foreground">{label}
      <Input className="mt-1" maxLength={300} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Pencil className="h-3.5 w-3.5" /> Edit</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Edit provider details</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROVIDER_FIELDS.map(([key, label]) => field(key, label))}
            {field("states", "States (comma separated)")}
            {practice ? field("legal_name", "Practice legal name") : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}