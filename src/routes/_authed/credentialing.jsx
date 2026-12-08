import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LayoutGrid, List, Plus } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import Filters from "@/components/shared/Filters";
import KpiCard from "@/components/shared/KpiCard";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import ExportMenu from "@/components/shared/ExportMenu";
import { Button } from "@/components/ui/button";
import ApplicationDrawer from "@/components/credentialing/ApplicationDrawer";
import NewApplicationDialog from "@/components/credentialing/NewApplicationDialog";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { repsLabel } from "@/lib/tracker";
import { REP_LIST, STATES } from "@/lib/constants";
import {
  applicationStaleness,
  formatDate,
  matchesFilters,
  staleTone,
  statusCounts,
  submissionBlock,
} from "@/lib/tracker";

export const Route = createFileRoute("/_authed/credentialing")({
  head: () => ({ meta: [{ title: "Credentialing · Credentialing Tracker" }] }),
  component: CredentialingPage,
});

const BOARD_COLUMNS = [
  { status: "not_started", label: "Not started" },
  { status: "submitted", label: "Submitted" },
  { status: "in_process", label: "In process" },
  { status: "pending", label: "Pending" },
  { status: "panel_closed", label: "Panel closed" },
  { status: "approved", label: "Approved" },
  { status: "denied", label: "Denied" },
];

function CredentialingPage() {
  const data = useTracker();
  const role = useAppRole();
  const [filters, setFilters] = useState({});
  const [view, setView] = useState("table");
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);

  const rows = useMemo(() => {
    const scoped =
      role === "client"
        ? data.applications.filter((app) => {
            const provider = data.providers.find((item) => item.id === app.provider_id);
            return provider?.practice_id === data.user?.practice_id;
          })
        : data.applications;
    return scoped
      .filter((app) => matchesFilters(app, filters, data.providers))
      .filter((app) => (filters.status ? app.status === filters.status : true))
      .map((app) => {
        const provider = data.providers.find((item) => item.id === app.provider_id);
        const practice = data.practices.find((item) => item.id === provider?.practice_id);
        return {
          ...app,
          providerName: provider?.full_name || "Unknown provider",
          practiceName: practice?.name || "No practice",
          staleness: applicationStaleness(app),
          blocked: submissionBlock(app, data),
        };
      });
  }, [data, filters, role]);

  const current = selected ? rows.find((row) => row.id === selected.id) || selected : null;

  if (data.loading) {
    return (
      <>
        <PageHeader title="Credentialing" description="Payer applications across every provider." />
        <PageSkeleton rows={6} />
      </>
    );
  }

  const counts = statusCounts(rows);

  const columns = [
    {
      key: "provider",
      header: "Provider",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-foreground">{row.providerName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{row.practiceName}</p>
        </div>
      ),
    },
    {
      key: "payer",
      header: "Payer",
      render: (row) => (
        <div>
          <p className="text-[13px]">{row.payer_name}</p>
          <p className="text-[11px] text-muted-foreground">
            {row.state} · {row.line_of_business}
          </p>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    { key: "submitted", header: "Submitted", render: (row) => formatDate(row.submitted_date) },
    { key: "expected", header: "Expected", render: (row) => formatDate(row.expected_decision_date) },
    {
      key: "stale",
      header: "Stale",
      render: (row) => {
        if (row.staleness === null) return <span className="text-muted-foreground">Not set</span>;
        const tone = staleTone(row.staleness);
        return (
          <span className={tone === "red" ? "font-semibold text-primary" : tone === "amber" ? "font-semibold text-amber-600" : "text-muted-foreground"}>
            {row.staleness}d
          </span>
        );
      },
    },
    { key: "rep", header: "Reps", render: (row) => repsLabel(row) },
    {
      key: "blocked",
      header: "Readiness",
      render: (row) =>
        row.blocked ? (
          <span className="text-[11px] text-primary">{row.blocked}</span>
        ) : (
          <StatusBadge status="good_to_go" label="Ready" />
        ),
    },
  ];

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Credentialing"
        description="Every payer application, with submission gated on readiness."
        actions={
          <>
            <div className="flex overflow-hidden rounded-md border border-border">
              <button
                type="button"
                onClick={() => setView("table")}
                className={`flex h-9 w-9 items-center justify-center ${view === "table" ? "bg-accent text-primary" : "text-muted-foreground hover:bg-secondary"}`}
                aria-label="Table view"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setView("board")}
                className={`flex h-9 w-9 items-center justify-center border-l border-border ${view === "board" ? "bg-accent text-primary" : "text-muted-foreground hover:bg-secondary"}`}
                aria-label="Board view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
            <ExportMenu
              filename="applications"
              title="Applications"
              columns={[
                { header: "Provider", value: (row) => row.providerName },
                { header: "Practice", value: (row) => row.practiceName },
                { header: "Payer", value: (row) => row.payer_name },
                { header: "State", value: (row) => row.state },
                { header: "Line", value: (row) => row.line_of_business },
                { header: "Status", value: (row) => row.status },
                { header: "Submitted", value: (row) => row.submitted_date || "" },
                { header: "Expected", value: (row) => row.expected_decision_date || "" },
                { header: "Reps", value: (row) => repsLabel(row, "") },
              ]}
              rows={rows}
            />
            {role === "admin" || role === "manager" ? (
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New application
              </Button>
            ) : null}
          </>
        }
      >
        <Filters
          fields={["practice", "provider", "payer", "rep", "state", "lineOfBusiness"]}
          value={filters}
          onChange={setFilters}
          options={{
            practices: data.practices,
            providers: data.providers,
            payers: data.payers,
            reps: REP_LIST,
            states: STATES,
            lines: ["Medicare", "Medicaid", "Commercial"],
          }}
        />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label="Applications" value={rows.length} hint="in view" />
        <KpiCard label="In process" value={counts.in_process || 0} tone="warning" hint="being worked" />
        <KpiCard label="Pending" value={counts.pending || 0} hint="waiting on something" />
        <KpiCard label="Approved" value={counts.approved || 0} tone="success" hint="all time" />
        <KpiCard label="Panel closed" value={counts.panel_closed || 0} hint="re-check later" />
      </div>

      {view === "table" ? (
        <DataTable
          columns={columns}
          rows={rows}
          onRowClick={(row) => setSelected(row)}
          empty={<EmptyState title="No applications match these filters" description="Clear the filters or create an application." />}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {BOARD_COLUMNS.map((column) => {
            const cards = rows.filter((row) => row.status === column.status);
            return (
              <div key={column.status} className="w-[260px] shrink-0">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{column.label}</p>
                  <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {cards.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {cards.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSelected(card)}
                      className="card-surface w-full p-3 text-left transition-shadow hover:shadow-[0_4px_16px_rgba(16,24,40,0.08)]"
                    >
                      <p className="text-[12px] font-medium text-foreground">{card.providerName}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {card.payer_name} · {card.state}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <StatusBadge status={card.status} />
                        {card.staleness !== null ? (
                          <span className={staleTone(card.staleness) === "red" ? "text-[10px] font-semibold text-primary" : "text-[10px] text-muted-foreground"}>
                            {card.staleness}d
                          </span>
                        ) : null}
                      </div>
                    </button>
                  ))}
                  {!cards.length ? (
                    <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[11px] text-muted-foreground">
                      Empty
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ApplicationDrawer application={current} open={Boolean(current)} onOpenChange={(next) => !next && setSelected(null)} />
      <NewApplicationDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}