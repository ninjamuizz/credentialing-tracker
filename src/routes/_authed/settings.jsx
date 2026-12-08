import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import IntegrationsPanel from "@/components/settings/IntegrationsPanel";
import AutomationPanel from "@/components/settings/AutomationPanel";
import TeamPanel from "@/components/settings/TeamPanel";
import VaultPanel from "@/components/settings/VaultPanel";
import VaultKeyGate from "@/components/portals/VaultKeyGate";
import { useTracker } from "@/lib/TrackerContext";
import { requireManagerPage } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Settings · Credentialing Tracker" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const data = useTracker();

  if (data.loading) {
    return (
      <>
        <PageHeader title="Settings" description="Integrations, automation, team roles and the portal vault." />
        <PageSkeleton rows={5} />
      </>
    );
  }

  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader
        title="Settings"
        description="Integrations, automation, team roles and the encrypted portal vault."
      />
      <IntegrationsPanel />
      <AutomationPanel />
      <TeamPanel />
      <VaultKeyGate>
        <VaultPanel />
      </VaultKeyGate>
    </div>
  );
}