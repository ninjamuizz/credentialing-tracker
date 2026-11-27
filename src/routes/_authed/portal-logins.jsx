import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import PortalLoginsByPractice from "@/components/settings/PortalLoginsByPractice";

export const Route = createFileRoute("/_authed/portal-logins")({
  head: () => ({ meta: [{ title: "Portal logins · Credentialing Tracker" }] }),
  component: PortalLoginsPage,
});

function PortalLoginsPage() {
  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader
        title="Portal logins"
        description="Every saved portal login in one place — encrypted at rest, with each reveal written to the audit log. Only managers and admins can view or reveal passwords."
      />
      <PortalLoginsByPractice />
    </div>
  );
}