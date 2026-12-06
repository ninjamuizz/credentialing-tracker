import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Eye, KeyRound, Lock } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listPortalSecretsFn, revealPortalSecretFn, savePortalSecretFn } from "@/lib/server-fns";
import { getVaultKey } from "@/lib/vault-key";
import { useTracker } from "@/lib/TrackerContext";

const EMPTY = { portal: "", username: "", secret: "", notes: "", practiceId: "" };

export default function VaultPanel() {
  const data = useTracker();
  const listFn = useServerFn(listPortalSecretsFn);
  const saveFn = useServerFn(savePortalSecretFn);
  const revealFn = useServerFn(revealPortalSecretFn);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [revealed, setRevealed] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await listFn({ data: { vaultKey: getVaultKey() } });
      if (result.ok) {
        setItems(result.items);
        setError("");
      } else {
        setError(result.error);
      }
    } catch {
      setError("Only managers can open the portal vault.");
    }
  }, [listFn]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.portal || !form.username || !form.secret) {
      toast.error("Portal, username and password are required.");
      return;
    }
    setBusy(true);
    const result = await saveFn({ data: { ...form, vaultKey: getVaultKey() } });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setForm(EMPTY);
    toast.success("Portal login encrypted and saved.");
    load();
  };

  const reveal = async (item) => {
    const result = await revealFn({ data: { id: item.id, vaultKey: getVaultKey() } });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setRevealed((current) => ({ ...current, [item.id]: result.secret }));
  };

  return (
    <SectionCard
      title="Portal logins"
      description="Encrypted at rest. Anyone with the portal vault key can reveal a password, and every reveal is written to the activity log."
    >
      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-foreground">{item.portal}</p>
              <p className="text-[11px] text-muted-foreground">
                {item.username}
                {item.practice_id ? ` · ${data.practices.find((practice) => practice.id === item.practice_id)?.name || ""}` : ""}
              </p>
              {revealed[item.id] ? (
                <p className="mt-1 rounded bg-secondary px-2 py-1 font-mono text-[11px] text-foreground">{revealed[item.id]}</p>
              ) : null}
            </div>
            <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => reveal(item)}>
              <Eye className="mr-1 h-3 w-3" />
              {revealed[item.id] ? "Reveal again" : "Reveal"}
            </Button>
          </div>
        ))}
        {!items.length && !error ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">
            No portal logins stored yet.
          </p>
        ) : null}
      </div>

      <div className="mt-4 space-y-2 rounded-lg bg-secondary/60 p-3">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
          <KeyRound className="h-3.5 w-3.5" />
          Add a portal login
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <Label className="text-[10px]">Portal</Label>
            <Input value={form.portal} onChange={(event) => setForm({ ...form, portal: event.target.value })} className="mt-1 h-9 text-xs" placeholder="Availity" />
          </div>
          <div>
            <Label className="text-[10px]">Practice</Label>
            <Select value={form.practiceId || "none"} onValueChange={(value) => setForm({ ...form, practiceId: value === "none" ? "" : value })}>
              <SelectTrigger className="mt-1 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No practice</SelectItem>
                {data.practices.map((practice) => (
                  <SelectItem key={practice.id} value={practice.id}>
                    {practice.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[10px]">Username</Label>
            <Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-1 h-9 text-xs" />
          </div>
          <div>
            <Label className="text-[10px]">Password</Label>
            <Input type="password" value={form.secret} onChange={(event) => setForm({ ...form, secret: event.target.value })} className="mt-1 h-9 text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-[10px]">Notes</Label>
            <Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="mt-1 h-9 text-xs" placeholder="Security question, MFA owner…" />
          </div>
        </div>
        <Button size="sm" onClick={save} disabled={busy}>
          {busy ? "Encrypting…" : "Save encrypted login"}
        </Button>
      </div>
    </SectionCard>
  );
}