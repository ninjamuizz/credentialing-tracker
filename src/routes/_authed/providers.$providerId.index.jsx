import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mail, Phone, MapPin } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { formatDate, payerReadiness, providerReadiness } from "@/lib/tracker";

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
  const targets = data.targets.filter((target) => target.provider_id === providerId);
  const apps = data.applications.filter((app) => app.provider_id === providerId);
  const requests = data.requests.filter((request) => request.provider_id === providerId);

  if (!provider || !readiness) return null;

  const details = [
    { label: "Practice", value: practice?.name || "—" },
    { label: "Legal name", value: practice?.legal_name || "—" },
    { label: "Specialty", value: provider.specialty || "—" },
    { label: "Credentials", value: provider.credentials || "—" },
    { label: "Individual NPI", value: provider.npi || "—" },
    { label: "CAQH ID", value: provider.caqh_id || "—" },
    { label: "LinxMD provider ID", value: provider.linxmd_provider_id || "Not linked" },
    { label: "Assigned rep", value: provider.assigned_rep || "Unassigned" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <SectionCard className="lg:col-span-4" title="Provider details">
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

      <SectionCard
        className="lg:col-span-8"
        title="Selected insurances"
        description="Readiness is calculated per payer, so a provider can be ready for one and blocked for another."
        noPadding
      >
        {targets.length ? (
          <ul className="divide-y divide-border">
            {targets.map((target) => {
              const perPayer = payerReadiness(provider.id, target.payer_name, data);
              const app = apps.find((item) => item.payer_name === target.payer_name && item.state === target.state);
              return (
                <li key={target.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-foreground">{target.payer_name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {target.state} · {target.line_of_business}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {app ? <StatusBadge status={app.status} /> : null}
                    <StatusBadge status={perPayer.ready ? "good_to_go" : "blocked"} label={perPayer.ready ? "Ready" : "Not ready"} />
                    <Button variant="ghost" size="sm" className="text-xs" asChild>
                      <Link to="/providers/$providerId/credentialing" params={{ providerId: provider.id }}>
                        Applications
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title="No insurances selected"
            description="Sync from LinxMD or add targets from the import page."
          />
        )}
      </SectionCard>

      <SectionCard className="lg:col-span-7" title="Applications" description="Latest payer applications" noPadding>
        <DataTable
          compact
          className="rounded-none border-0"
          columns={[
            { key: "payer", header: "Payer", render: (row) => row.payer_name },
            { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
            { key: "submitted", header: "Submitted", render: (row) => formatDate(row.submitted_date) },
            {
              key: "expected",
              header: "Expected",
              render: (row) => formatDate(row.expected_decision_date),
            },
            {
              key: "remarks",
              header: "Remarks",
              render: (row) => (row.remarks ? <span className="line-clamp-2 max-w-[200px] text-[12px] text-muted-foreground">{row.remarks}</span> : <span className="text-muted-foreground">—</span>),
            },
          ]}
          rows={apps.slice(0, 6)}
          empty={<EmptyState title="No applications yet" />}
        />
      </SectionCard>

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