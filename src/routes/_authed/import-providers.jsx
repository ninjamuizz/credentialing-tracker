import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import ImportProvidersCsvCard from "@/components/import/ImportProvidersCsvCard";
import ImportProvidersPdfCard from "@/components/import/ImportProvidersPdfCard";

export const Route = createFileRoute("/_authed/import-providers")({
  head: () => ({ meta: [{ title: "Import providers · Credentialing Tracker" }] }),
  component: ImportProvidersPage,
});

function ImportProvidersPage() {
  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader
        title="Import providers"
        description="Bring many providers in at once from a CSV or a provider intake PDF. New providers show up across the whole app with CAQH, selected insurances and the standard checklist."
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <ImportProvidersCsvCard />
        <ImportProvidersPdfCard />
      </div>
    </div>
  );
}