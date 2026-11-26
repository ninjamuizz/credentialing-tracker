import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import Filters from "@/components/shared/Filters";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import ExportMenu from "@/components/shared/ExportMenu";
import { useTracker } from "@/lib/TrackerContext";
import { formatDateTime } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/audit-log")({
  head: () => ({ meta: [{ title: "Audit log · Credentialing Tracker" }] }),
  component: AuditLogPage,
});

function AuditLogPage() {
  const data = useTracker();
  const [filters, setFilters] = useState({});

  const rows = useMemo(
    () =>
      data.auditLogs
        .filter((entry) => (filters.action ? entry.action === filters.action : true))
        .filter((entry) => (filters.entity ? entry.entity === filters.entity : true))
        .slice(0, 400),
    [data.auditLogs, filters],
  );

  if (data.loading) {
    return (
      <>
        <PageHeader title="Audit log" description="Every change, who made it and when." />
        <PageSkeleton rows={6} />
      </>
    );
  }

  const columns = [
    { key: "date", header: "When", render: (row) => <span className="text-[12px] text-muted-foreground">{formatDateTime(row.created_date)}</span> },
    { key: "actor", header: "Who", render: (row) => <span className="text-[13px]">{row.actor || row.actor_email || "System"}</span> },
    { key: "action", header: "Action", render: (row) => <span className="text-[12px] capitalize">{row.action?.replace(/_/g, " ")}</span> },
    { key: "entity", header: "Record type", render: (row) => <span className="text-[12px]">{row.entity || "—"}</span> },
    { key: "summary", header: "Change", render: (row) => <span className="text-[12px] text-muted-foreground">{row.summary}</span> },
  ];

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Audit log"
        description="Every change, who made it and when. Status history and follow-ups are immutable."
        actions={
          <ExportMenu
            filename="audit-log"
            title="Audit log"
            columns={[
              { header: "When", value: (row) => row.created_date },
              { header: "Who", value: (row) => row.actor || row.actor_email || "" },
              { header: "Action", value: (row) => row.action },
              { header: "Record", value: (row) => row.entity || "" },
              { header: "Change", value: (row) => row.summary },
            ]}
            rows={rows}
          />
        }
      >
        <Filters
          fields={["action", "entity"]}
          value={filters}
          onChange={setFilters}
          options={{
            action: ["create", "update", "delete", "status_change", "import", "sync", "request", "reveal"],
            entity: ["Application", "Provider", "Practice", "ChecklistItem", "PortalRequirement", "MissingRequest", "Followup", "ApplicationAttachment", "Notification", "PortalCredential"],
          }}
        />
      </PageHeader>

      <DataTable
        columns={columns}
        rows={rows}
        empty={<EmptyState title="No audit entries yet" description="Changes appear here as the team works." />}
      />
    </div>
  );
}