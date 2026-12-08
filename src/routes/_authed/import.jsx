import { createFileRoute, Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { requireManagerPage } from "@/lib/route-guards";
import PageHeader from "@/components/shared/PageHeader";
import ImportSheetCard from "@/components/import/ImportSheetCard";
import ManualProviderCard from "@/components/import/ManualProviderCard";
import ImportProvidersCsvCard from "@/components/import/ImportProvidersCsvCard";
import ImportCredentialingGridCard from "@/components/import/ImportCredentialingGridCard";
import { useTracker } from "@/lib/TrackerContext";

export const Route = createFileRoute("/_authed/import")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Import · Credentialing Tracker" }] }),
  component: ImportPage,
});

function ImportPage() {
  const data = useTracker();

  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader
        title="Import and manual entry"
        description="LinxMD is not connected yet, so providers can arrive three ways: manual entry, pasted checklist, or the old Excel tracker."
      />

      <div className="card-surface flex items-start gap-3 p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
          <Info className="h-4 w-4" />
        </span>
        <div className="text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Rule applied on every import</p>
          <p className="mt-0.5">
            A checklist item with no upload is marked <span className="font-medium text-primary">missing</span> and raises a
            high-priority alert. Duplicate practice names are merged, typos are cleaned, and every change is listed below the
            import.
          </p>
          <p className="mt-1">
            {data.providers.length} providers, {data.practices.length} practices and {data.payers.length} payers are already
            loaded.
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ImportSheetCard />
        <ManualProviderCard />
        <ImportProvidersCsvCard />
        <ImportCredentialingGridCard />
      </div>

      <div className="text-center text-xs text-muted-foreground">
        Need to bring in many providers at once?{" "}
        <Link to="/import-providers" className="text-primary hover:underline">
          Open the bulk provider import page
        </Link>
      </div>
    </div>
  );
}