import { createFileRoute } from "@tanstack/react-router";
import ProviderPortalLogins from "@/components/portals/ProviderPortalLogins";

export const Route = createFileRoute("/_authed/providers/$providerId/portals")({
  head: () => ({ meta: [{ title: "Portals · Credentialing Tracker" }] }),
  component: ProviderPortals,
});

function ProviderPortals() {
  const { providerId } = Route.useParams();
  return <ProviderPortalLogins providerId={providerId} />;
}