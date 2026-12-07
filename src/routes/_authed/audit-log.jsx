import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import EmptyState from "@/components/shared/EmptyState";
import PageSkeleton from "@/components/shared/PageSkeleton";
import ActivityFilters from "@/components/audit/ActivityFilters";
import { Button } from "@/components/ui/button";
import { useIsManager } from "@/lib/roles";
import { formatDateTime } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/audit-log")({
  head: () => ({ meta: [{ title: "Activity log · Credentialing Tracker" }] }),
  component: AuditLogPage,
});

const COLUMNS = [
  { key: "date", header: "When", render: (row) => <span className="text-[12px] text-muted-foreground">{formatDateTime(row.created_date)}</span> },
  { key: "actor", header: "Who", render: (row) => <div><p className="text-[13px]">{row.actor || "System"}</p><p className="text-[11px] text-muted-foreground">{row.actor_email}</p></div> },
  { key: "action", header: "Action", render: (row) => <span className="text-[12px] capitalize">{row.action === "view" ? "Opened page" : row.action?.replace(/_/g, " ")}</span> },
  { key: "entity", header: "Record type", render: (row) => <span className="text-[12px]">{row.entity || "General"}</span> },
  { key: "summary", header: "Details", render: (row) => <span className="text-[12px] text-muted-foreground">{row.summary}</span> },
];

function AuditLogPage() {
  const isManager = useIsManager();
  const [filters, setFilters] = useState({ action: "", person: "" });
  const query = { ...(filters.action ? { action: filters.action } : {}), ...(filters.person ? { actor_email: filters.person } : {}) };

  const people = useQuery({
    queryKey: ["activity-people"],
    enabled: isManager,
    queryFn: async () => (await base44.entities.AuditLog.list({ distinct: "actor_email" })).items.filter(Boolean),
  });
  const logs = useInfiniteQuery({
    queryKey: ["activity-log", query],
    enabled: isManager,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => base44.entities.AuditLog.filter(query, { sort: "-created_date", limit: 50, ...(pageParam ? { cursor: pageParam } : {}) }),
    getNextPageParam: (page) => (page.has_more ? page.next_cursor : undefined),
  });

  if (!isManager) {
    return <EmptyState icon={ShieldAlert} title="Admins and managers only" description="The activity log is visible to admins and managers." />;
  }

  const rows = logs.data?.pages.flatMap((page) => page.items) || [];
  return (
    <div className="animate-fade-rise space-y-4">
      <PageHeader title="Activity log" description="Every page opened, change made, import and portal access, with who did it and when.">
        <ActivityFilters value={filters} onChange={setFilters} people={people.data || []} />
      </PageHeader>
      {logs.isLoading ? <PageSkeleton rows={6} /> : (
        <DataTable columns={COLUMNS} rows={rows} empty={<EmptyState title="No activity yet" description="Activity appears here as the team works." />} />
      )}
      {logs.hasNextPage ? (
        <div className="flex justify-center">
          <Button variant="outline" size="sm" onClick={() => logs.fetchNextPage()} disabled={logs.isFetchingNextPage}>
            {logs.isFetchingNextPage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Load more
          </Button>
        </div>
      ) : null}
    </div>
  );
}