import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, Loader2, Lock, LockOpen } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyVaultKeyFn } from "@/lib/server-fns";
import { clearVaultKey, getVaultKey, setVaultKey } from "@/lib/vault-key";

export default function VaultKeyGate({ children }) {
  const verify = useServerFn(verifyVaultKeyFn);
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setUnlocked(!!getVaultKey());
    setReady(true);
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await verify({ data: { vaultKey: value } }).catch((err) => ({ ok: false, error: err.message }));
    setBusy(false);
    if (!result.ok) return setError(result.error || "That key is not correct.");
    setVaultKey(value);
    setValue("");
    setUnlocked(true);
  };

  const lock = () => {
    clearVaultKey();
    setUnlocked(false);
  };

  if (!ready) return null;
  if (unlocked) {
    return (
      <div className="space-y-3">
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={lock}><LockOpen className="h-3.5 w-3.5" />Lock portals</Button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <SectionCard title="Portals are locked" description="Enter the portal vault key to see usernames and passwords. Every unlock is logged.">
      <form onSubmit={submit} className="flex max-w-md flex-col gap-2 sm:flex-row">
        <Input type="password" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Portal vault key" autoComplete="off" className="h-9 text-sm" />
        <Button type="submit" size="sm" className="h-9" disabled={busy || !value}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}Unlock
        </Button>
      </form>
      {error ? <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-destructive"><Lock className="h-3 w-3" />{error}</p> : null}
    </SectionCard>
  );
}