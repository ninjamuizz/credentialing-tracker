import { createFileRoute } from "@tanstack/react-router";
import ProviderSheetTable from "@/components/providers/ProviderSheetTable";
export const Route = createFileRoute("/_authed/providers/$providerId/remarks")({
  head: () => ({ meta: [{ title: "Remarks · Credentialing Tracker" }] }), component: ProviderRemarks,
});
function ProviderRemarks() { const { providerId } = Route.useParams(); return <ProviderSheetTable providerId={providerId} />; }