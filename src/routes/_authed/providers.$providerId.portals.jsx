import { createFileRoute } from "@tanstack/react-router";
import ProviderPortalLogins from "@/components/portals/ProviderPortalLogins";
import VaultKeyGate from "@/components/portals/VaultKeyGate";

export const Route = createFileRoute("/_authed/providers/$providerId/portals")({
  head: () => ({ meta: [{ title: "Portals · Credentialing Tracker" }] }),
  component: ProviderPortals,
});

function ProviderPortals() {
  const { providerId } = Route.useParams();
  return (
    <VaultKeyGate>
      <ProviderPortalLogins providerId={providerId} />
    </VaultKeyGate>
  );
}