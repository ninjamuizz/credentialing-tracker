import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { savePortalSecretFn } from "@/lib/server-fns";
import { getVaultKey } from "@/lib/vault-key";

const EMPTY = { portal: "", username: "", secret: "", portalUrl: "" };

export default function AddPortalDialog({ practiceId, providerId, onSaved }) {
  const saveFn = useServerFn(savePortalSecretFn);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }), className: "mt-1 h-9 text-xs" });

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await saveFn({ data: { ...form, practiceId, providerId, vaultKey: getVaultKey() } }).catch((err) => ({ ok: false, error: err.message }));
    setBusy(false);
    if (!result.ok) return toast.error(result.error);
    toast.success("Portal added.");
    setForm(EMPTY);
    setOpen(false);
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 text-[11px]"><Plus className="h-3 w-3" />Add portal</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Add a portal login</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div><Label className="text-xs">Portal</Label><Input {...field("portal")} placeholder="Availity" required /></div>
          <div><Label className="text-xs">Username</Label><Input {...field("username")} required autoComplete="off" /></div>
          <div><Label className="text-xs">Password</Label><Input {...field("secret")} type="password" required autoComplete="new-password" /></div>
          <div><Label className="text-xs">Portal link (optional)</Label><Input {...field("portalUrl")} placeholder="Filled in automatically for known portals" /></div>
          <DialogFooter>
            <Button type="submit" size="sm" disabled={busy}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Add portal</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}