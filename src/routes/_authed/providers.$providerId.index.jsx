import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, MapPin } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { useTracker } from "@/lib/TrackerContext";
import { formatDate, providerReadiness } from "@/lib/tracker";
import ProviderInsurances from "@/components/providers/ProviderInsurances";
import ProviderSheetTable from "@/components/providers/ProviderSheetTable";
import EditProviderDialog from "@/components/providers/EditProviderDialog";

export const Route = createFileRoute("/_authed/providers/$providerId/")({
  head: () => ({ meta: [{ title: "Provider overview · Credentialing Tracker" }] }),
  component: ProviderOverview,
});

function ProviderOverview() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const provider = data.providers.find((item) => item.id === providerId);
  const practice = data.practices.find((item) => item.id === provider?.practice_id);
  const readiness = useMemo(() => (provider ? providerReadiness(provider.id, data) : null), [provider, data]);
  const requests = data.requests.filter((request) => request.provider_id === providerId);

  if (!provider || !readiness) return null;

  const details = [
    { label: "Practice", value: practice?.name || "Not set" },
    { label: "Legal name", value: practice?.legal_name || "Not set" },
    { label: "Specialty", value: provider.specialty || "Not set" },
    { label: "Credentials", value: provider.credentials || "Not set" },
    { label: "Individual NPI", value: provider.npi || "Not set" },
    { label: "CAQH ID", value: provider.caqh_id || "Not set" },
    { label: "LinxMD provider ID", value: provider.linxmd_provider_id || "Not linked" },
    { label: "Assigned rep", value: provider.assigned_rep || "Unassigned" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <SectionCard
        className="lg:col-span-4"
        title="Provider details"
        action={<EditProviderDialog provider={provider} practice={practice} />}
      >
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {details.map((row) => (
            <div key={row.label}>
              <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{row.label}</dt>
              <dd className="mt-0.5 text-[13px] text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-3.5 w-3.5" /> {provider.email || "No email"}
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone className="h-3.5 w-3.5" /> {provider.phone || "No phone"}
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" /> {(provider.states || []).join(", ") || "No state"}
          </p>
        </div>
        <div className="mt-4 rounded-lg bg-secondary p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Readiness</p>
          <div className="mt-1.5 flex items-center justify-between">
            <StatusBadge status={readiness.status} />
            <span className="text-xs text-muted-foreground">
              {readiness.availableCount}/{readiness.requiredItems.length} documents
            </span>
          </div>
          {readiness.missingCount ? (
            <p className="mt-2 text-[11px] text-primary">Missing: {readiness.missingNames.join(", ")}</p>
          ) : null}
        </div>
      </SectionCard>

      <ProviderInsurances providerId={providerId} />

      <div className="lg:col-span-12"><ProviderSheetTable providerId={providerId} /></div>

      <SectionCard className="lg:col-span-5" title="Open requests" description="Missing items sent to the provider" noPadding>
        {requests.filter((request) => request.status !== "received").length ? (
          <ul className="divide-y divide-border">
            {requests
              .filter((request) => request.status !== "received")
              .map((request) => (
                <li key={request.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{request.target_label}</p>
                    <StatusBadge status={request.status} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Sent {formatDate(request.sent_date)} · next {formatDate(request.next_follow_up_date)}
                  </p>
                </li>
              ))}
          </ul>
        ) : (
          <EmptyState title="No open requests" description="Nothing is waiting on the provider." />
        )}
      </SectionCard>
    </div>
  );
}