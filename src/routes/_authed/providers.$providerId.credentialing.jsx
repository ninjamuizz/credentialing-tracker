import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import ApplicationDrawer from "@/components/credentialing/ApplicationDrawer";
import NewApplicationDialog from "@/components/credentialing/NewApplicationDialog";
import { useTracker } from "@/lib/TrackerContext";
import { useIsManager } from "@/lib/roles";
import { applicationStaleness, formatDate, payerReadiness, staleTone } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/providers/$providerId/credentialing")({
  head: () => ({ meta: [{ title: "Credentialing · Credentialing Tracker" }] }),
  component: ProviderCredentialingTab,
});

function ProviderCredentialingTab() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const isManager = useIsManager();
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);

  const applications = data.applications.filter((app) => app.provider_id === providerId);
  const targets = data.targets.filter((target) => target.provider_id === providerId);
  const provider = data.providers.find((item) => item.id === providerId);
  const current = selected ? applications.find((app) => app.id === selected.id) || selected : null;

  const columns = [
    { key: "payer", header: "Payer", render: (row) => <span className="text-[13px] font-medium">{row.payer_name}</span> },
    { key: "provider", header: "Provider Name", render: () => provider?.full_name || "" },
    { key: "state", header: "State" },
    { key: "lob", header: "Line", render: (row) => row.line_of_business },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    { key: "submitted", header: "Submitted", render: (row) => formatDate(row.submitted_date) },
    {
      key: "turnaround",
      header: "Turnaround",
      render: (row) => row.turnaround_time || (row.payer_stated_processing_days ? `${row.payer_stated_processing_days}d` : <span className="text-muted-foreground">Not set</span>),
    },
    {
      key: "remarks",
      header: "Remarks",
      render: (row) => (row.remarks ? <span className="block min-w-48 whitespace-pre-wrap break-words text-[12px] text-muted-foreground">{row.remarks}</span> : <span className="text-muted-foreground">Not set</span>),
    },
    {
      key: "followup",
      header: "Follow-up date & remarks",
      render: (row) => {
        const date = row.next_followup_date ? formatDate(row.next_followup_date) : "";
        const text = row.followup_remarks || "";
        if (!date && !text) return <span className="text-muted-foreground">Not set</span>;
        return (
          <div className="max-w-[240px]">
            {date ? <p className="text-[11px] font-medium text-foreground">{date}</p> : null}
            {text ? <p className="whitespace-pre-wrap break-words text-[12px] text-muted-foreground">{text}</p> : null}
          </div>
        );
      },
    },
    {
      key: "expected",
      header: "Expected decision",
      render: (row) => formatDate(row.expected_decision_date),
    },
    {
      key: "stale",
      header: "Days since work",
      render: (row) => {
        const days = applicationStaleness(row);
        if (days === null) return <span className="text-muted-foreground">Not set</span>;
        const tone = staleTone(days);
        return (
          <span
            className={
              tone === "red"
                ? "font-semibold text-primary"
                : tone === "amber"
                  ? "font-semibold text-amber-600"
                  : "text-muted-foreground"
            }
          >
            {days}d
          </span>
        );
      },
    },
    {
      key: "open",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (row) => (
        <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelected(row)}>
          Open / Assign
        </Button>
      ),
    },
  ];

  const unstarted = useMemo(
    () =>
      targets.filter(
        (target) => !applications.some((app) => app.payer_name === target.payer_name && app.state === target.state),
      ),
    [targets, applications],
  );

  return (
    <div className="space-y-4">
      <SectionCard
        title="Applications"
        description="Every payer application for this provider"
        action={
          isManager ? (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New application
            </Button>
          ) : null
        }
        noPadding
      >
        <DataTable
          compact
          className="rounded-none border-0"
          columns={columns}
          rows={applications}
          onRowClick={(row) => setSelected(row)}
          empty={<EmptyState title="No applications yet" description="Start with an insurance from the list below." />}
        />
      </SectionCard>

      <SectionCard title="Intake selections without an application" description="Previously entered selections, not additional payer-level records from the status sheet" noPadding>
        {unstarted.length ? (
          <ul className="divide-y divide-border">
            {unstarted.map((target) => {
              const perPayer = payerReadiness(providerId, target.payer_name, data);
              return (
                <li key={target.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="text-[13px] font-medium text-foreground">{target.payer_name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {target.state} · {target.line_of_business}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={perPayer.ready ? "good_to_go" : "blocked"} label={perPayer.ready ? "Ready" : `Blocked: missing ${perPayer.missing.length}`} />
                    {isManager ? (
                      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setCreating(true)}>
                        Start
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="All insurances have an application" />
        )}
      </SectionCard>

      <ApplicationDrawer application={current} open={Boolean(current)} onOpenChange={(next) => !next && setSelected(null)} />
      <NewApplicationDialog open={creating} onOpenChange={setCreating} defaultProviderId={providerId} />
    </div>
  );
}