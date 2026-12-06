import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Loader2, Lock } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import EmptyState from "@/components/shared/EmptyState";
import PortalLoginRow from "@/components/portals/PortalLoginRow";
import ImportPortalLoginsCard from "@/components/portals/ImportPortalLoginsCard";
import { listPortalSecretsFn } from "@/lib/server-fns";
import { getVaultKey } from "@/lib/vault-key";
import { useTracker } from "@/lib/TrackerContext";
import AddPortalDialog from "@/components/portals/AddPortalDialog";

export default function ProviderPortalLogins({ providerId }) {
  const { providers } = useTracker();
  const practiceId = providers.find((item) => item.id === providerId)?.practice_id || "";
  const list = useServerFn(listPortalSecretsFn);
  const query = useQuery({ queryKey: ["portal-logins"], queryFn: () => list({ data: { vaultKey: getVaultKey() } }) });
  const result = query.data;
  const logins = (result?.items || []).filter((item) => item.provider_id === providerId);

  return (
    <div className="space-y-4">
      <SectionCard title="Portal logins" description="Usernames, passwords and links for this provider's insurance portals." noPadding action={<AddPortalDialog providerId={providerId} practiceId={practiceId} onSaved={() => query.refetch()} />}>
        {query.isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : result && !result.ok ? (
          <p className="flex items-center gap-2 p-5 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" />{result.error}</p>
        ) : logins.length ? (
          logins.map((login) => <PortalLoginRow key={login.id} login={login} />)
        ) : (
          <EmptyState icon={KeyRound} title="No portal logins yet" description="Click Add portal, or import the logins workbook below." />
        )}
      </SectionCard>
      <ImportPortalLoginsCard onImported={() => query.refetch()} />
    </div>
  );
}