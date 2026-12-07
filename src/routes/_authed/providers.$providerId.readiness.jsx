import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, FileWarning, Send, Upload } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import PriorityFlag from "@/components/shared/PriorityFlag";
import FileLink from "@/components/shared/FileLink";
import { Button } from "@/components/ui/button";
import DocumentDialog from "@/components/readiness/DocumentDialog";
import PortalDialog from "@/components/readiness/PortalDialog";
import MissingRequestDialog from "@/components/readiness/MissingRequestDialog";
import RequestDetailDialog from "@/components/readiness/RequestDetailDialog";
import { useTracker } from "@/lib/TrackerContext";
import { payerReadiness, providerReadiness, requestFunnel, formatDate } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/providers/$providerId/readiness")({
  head: () => ({ meta: [{ title: "Readiness · Credentialing Tracker" }] }),
  component: ProviderReadinessTab,
});

function ProviderReadinessTab() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const provider = data.providers.find((item) => item.id === providerId);
  const [docItem, setDocItem] = useState(null);
  const [portalItem, setPortalItem] = useState(null);
  const [requestState, setRequestState] = useState({ open: false, defaultTargetId: "" });
  const [detail, setDetail] = useState(null);

  const readiness = useMemo(() => (provider ? providerReadiness(provider.id, data) : null), [provider, data]);
  const targets = data.targets.filter((target) => target.provider_id === providerId);
  const requests = data.requests
    .filter((request) => request.provider_id === providerId)
    .sort((a, b) => (a.sent_date < b.sent_date ? 1 : -1));

  if (!provider || !readiness) return null;

  const funnel = requestFunnel(requests);
  const missingTargets = [
    ...readiness.missingItems.map((item) => ({ type: "checklist", id: item.id, label: item.label })),
    ...readiness.missingPortals.map((item) => ({ type: "portal", id: item.id, label: item.portal_name })),
  ];

  return (
    <div className="space-y-4">
      <div className={`card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${readiness.ready ? "border-emerald-200 bg-emerald-50/40" : ""}`}>
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${readiness.ready ? "bg-emerald-100 text-emerald-700" : "bg-primary/10 text-primary"}`}>
            {readiness.ready ? <CheckCircle2 className="h-5 w-5" /> : <FileWarning className="h-5 w-5" />}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={readiness.status} />
              {readiness.missingCount ? <PriorityFlag priority="high" label={`${readiness.daysMissing} days missing`} /> : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {readiness.ready
                ? "Everything required is available. Phase 2 applications are released."
                : `Missing: ${readiness.missingNames.join(", ") || "intake checklist"}`}
            </p>
          </div>
        </div>
        <Button size="sm" onClick={() => setRequestState({ open: true, defaultTargetId: "" })} disabled={!missingTargets.length}>
          <Send className="mr-1.5 h-3.5 w-3.5" />
          Request all missing
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Documents available", value: `${readiness.availableCount}/${readiness.requiredItems.length}` },
          { label: "Portals available", value: `${readiness.portalsAvailable}/${readiness.portalsRequired}` },
          { label: "Missing items", value: readiness.missingCount },
          { label: "Open requests", value: requests.filter((request) => request.status !== "received").length },
        ].map((stat) => (
          <div key={stat.label} className="card-surface p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 text-xl font-semibold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      {targets.length ? (
        <SectionCard title="Readiness by payer" description="A provider can be ready for one payer and blocked for another">
          <div className="flex flex-wrap gap-2">
            {targets.map((target) => {
              const perPayer = payerReadiness(provider.id, target.payer_name, data);
              return (
                <span
                  key={target.id}
                  title={perPayer.ready ? "All required items available" : `Missing: ${perPayer.missing.join(", ")}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    perPayer.ready
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {target.payer_name}
                  <span className="text-[10px] opacity-70">{perPayer.ready ? "ready" : `${perPayer.missing.length} missing`}</span>
                </span>
              );
            })}
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Documents checklist"
        description="Every missing item is flagged by its exact name"
        noPadding
        action={
          <Button variant="outline" size="sm" onClick={() => setRequestState({ open: true, defaultTargetId: "" })} disabled={!missingTargets.length}>
            Request
          </Button>
        }
      >
        <ul className="divide-y divide-border">
          {readiness.items.map((item) => (
            <li key={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-medium text-foreground">{item.label}</p>
                  <StatusBadge status={item.state} />
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {item.category || "Document"} · required by {(item.required_by_payers || []).join(", ") || "all payers"}
                  {item.expires_on ? ` · expires ${formatDate(item.expires_on)}` : ""}
                </p>
                {item.state === "not_applicable" && item.not_applicable_reason ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Not applicable: {item.not_applicable_reason}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {item.file_url ? <FileLink fileUrl={item.file_url} fileName={item.file_name} /> : null}
                {item.state === "missing" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={() => setRequestState({ open: true, defaultTargetId: item.id })}
                  >
                    <Send className="mr-1 h-3 w-3" />
                    Request
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={() => setDocItem(item)}>
                  <Upload className="mr-1 h-3 w-3" />
                  {item.state === "available" ? "Replace" : "Add"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {!readiness.items.length ? <EmptyState title="No checklist yet" description="Sync from LinxMD or paste a checklist on the import page." /> : null}
      </SectionCard>

      <SectionCard
        title="Portals checklist"
        description="CAQH is required for every provider"
        noPadding
      >
        <ul className="divide-y divide-border">
          {readiness.portals.map((item) => (
            <li key={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-medium text-foreground">{item.portal_name}</p>
                  <StatusBadge status={item.state} />
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Required by {(item.required_by_payers || []).join(", ") || "all payers"}
                  {item.notes ? ` · ${item.notes}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {item.state === "required_not_available" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={() => setRequestState({ open: true, defaultTargetId: item.id })}
                  >
                    <Send className="mr-1 h-3 w-3" />
                    Request
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={() => setPortalItem(item)}>
                  Update
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {!readiness.portals.length ? <EmptyState title="No portals tracked yet" /> : null}
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-8" title="Requests to provider" description="Every request, reply and follow-up" noPadding>
          {requests.length ? (
            <ul className="divide-y divide-border">
              {requests.map((request) => (
                <li key={request.id}>
                  <button
                    type="button"
                    onClick={() => setDetail(request)}
                    className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-secondary/60 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{request.target_label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {request.channel?.replace(/_/g, " ")} · sent {formatDate(request.sent_date)} · {request.follow_up_count || 0} follow-up(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {request.next_follow_up_date ? (
                        <span className="text-[11px] text-muted-foreground">next {formatDate(request.next_follow_up_date)}</span>
                      ) : null}
                      <StatusBadge status={request.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No requests sent" description="Request a missing item to start the tracker." />
          )}
        </SectionCard>

        <SectionCard className="lg:col-span-4" title="Request funnel" description="Live from request records">
          <ul className="space-y-3">
            {[
              { key: "request_sent", label: "Sent", color: "#2563EB" },
              { key: "pending", label: "Pending", color: "#EA580C" },
              { key: "no_response", label: "No response", color: "#DC2626" },
              { key: "received", label: "Received", color: "#059669" },
            ].map((step) => {
              const total = Math.max(1, ...Object.values(funnel));
              return (
                <li key={step.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{step.label}</span>
                    <span className="font-semibold text-foreground">{funnel[step.key]}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full" style={{ width: `${(funnel[step.key] / total) * 100}%`, background: step.color }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      </div>

      <DocumentDialog item={docItem} open={Boolean(docItem)} onOpenChange={(next) => !next && setDocItem(null)} />
      <PortalDialog item={portalItem} open={Boolean(portalItem)} onOpenChange={(next) => !next && setPortalItem(null)} />
      <MissingRequestDialog
        provider={provider}
        items={missingTargets}
        open={requestState.open}
        defaultTargetId={requestState.defaultTargetId}
        onOpenChange={(next) => setRequestState((current) => ({ ...current, open: next }))}
      />
      <RequestDetailDialog request={detail} open={Boolean(detail)} onOpenChange={(next) => !next && setDetail(null)} />
    </div>
  );
}