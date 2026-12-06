import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { revealPortalSecretFn } from "@/lib/server-fns";
import { getVaultKey } from "@/lib/vault-key";

export default function PortalLoginRow({ login }) {
  const reveal = useServerFn(revealPortalSecretFn);
  const [secret, setSecret] = useState("");

  const toggle = async () => {
    if (secret) return setSecret("");
    const result = await reveal({ data: { id: login.id, vaultKey: getVaultKey() } });
    if (!result.ok) return toast.error(result.error);
    setSecret(result.secret);
  };

  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast.success("Copied"));

  return (
    <div className="grid gap-2 border-b border-border px-5 py-3 last:border-0 sm:grid-cols-[1fr_1.2fr_1.2fr_auto] sm:items-center">
      <div>
        <p className="text-[13px] font-medium text-foreground">{login.portal}{login.label ? ` (${login.label})` : ""}</p>
        {login.portal_url ? (
          <a href={login.portal_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline">
            Open portal <ExternalLink className="h-3 w-3" />
          </a>
        ) : <p className="text-[11px] text-muted-foreground">No link on file</p>}
      </div>
      <button type="button" onClick={() => copy(login.username)} className="flex items-center gap-1.5 text-left text-xs text-foreground hover:text-primary">
        <span className="break-all">{login.username}</span><Copy className="h-3 w-3 shrink-0" />
      </button>
      <div className="flex items-center gap-1.5 text-xs">
        {secret ? (
          <button type="button" onClick={() => copy(secret)} className="flex items-center gap-1.5 font-mono hover:text-primary">
            <span className="break-all">{secret}</span><Copy className="h-3 w-3 shrink-0" />
          </button>
        ) : <span className="text-muted-foreground">{login.has_secret ? "••••••••" : "No password"}</span>}
      </div>
      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={toggle} disabled={!login.has_secret}>
        {secret ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        {secret ? "Hide" : "Show"}
      </Button>
    </div>
  );
}