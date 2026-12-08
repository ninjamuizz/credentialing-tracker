import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { requireManagerPage } from "@/lib/route-guards";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { downloadCsv } from "@/lib/utils";
import ImportProvidersCsvCard from "@/components/import/ImportProvidersCsvCard";
import ImportProvidersPdfCard from "@/components/import/ImportProvidersPdfCard";
import ImportCredentialingGridCard from "@/components/import/ImportCredentialingGridCard";

export const Route = createFileRoute("/_authed/import-providers")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Import providers · Credentialing Tracker" }] }),
  component: ImportProvidersPage,
});

function ImportProvidersPage() {
  const data = useTracker();

  const downloadReport = () => {
    const header = [
      "provider_name",
      "practice",
      "credentials",
      "specialty",
      "npi",
      "caqh_id",
      "email",
      "phone",
      "states",
      "assigned_rep",
      "intake_status",
      "payers",
    ];
    const rows = data.providers.map((p) => {
      const practice = data.practices.find((pr) => pr.id === p.practice_id)?.name || "";
      const payers = data.targets
        .filter((t) => t.provider_id === p.id)
        .map((t) => t.payer_name)
        .filter(Boolean)
        .join("; ");
      return [
        p.full_name,
        practice,
        p.credentials,
        p.specialty,
        p.npi,
        p.caqh_id,
        p.email,
        p.phone,
        (p.states || []).join("; "),
        p.assigned_rep,
        p.intake_status,
        payers,
      ];
    });
    if (!rows.length) return;
    downloadCsv("providers-report.csv", [header, ...rows]);
  };

  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader
        title="Import providers"
        description="Bring many providers in at once from a CSV or a provider intake PDF. New providers show up across the whole app with CAQH, selected insurances and the standard checklist."
        actions={
          <Button size="sm" variant="outline" onClick={downloadReport} disabled={!data.providers.length}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download full report
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <ImportProvidersCsvCard />
        <ImportProvidersPdfCard />
      </div>
      <ImportCredentialingGridCard />
    </div>
  );
}