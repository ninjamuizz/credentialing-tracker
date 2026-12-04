import { useState } from "react";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import EmptyState from "@/components/shared/EmptyState";
import StatusBadge from "@/components/shared/StatusBadge";
import ApplicationDrawer from "@/components/credentialing/ApplicationDrawer";
import { Button } from "@/components/ui/button";
import useProviderSheet from "@/hooks/useProviderSheet";
import { formatDate } from "@/lib/tracker";

export default function ProviderSheetTable({ providerId }) {
  const query = useProviderSheet(providerId);
  const [selected, setSelected] = useState(null);
  if (query.isPending) return <p className="p-4 text-sm text-muted-foreground">Loading payer rows…</p>;
  if (query.error) return <p role="alert" className="p-4 text-sm text-destructive">{query.error.message}</p>;
  const info = query.data.pages[0];
  const rows = query.data.pages.flatMap((page) => page.items);
  const columns = [
    { key: "payer", header: "Payer", render: (row) => <button className="text-left font-medium text-primary hover:underline" onClick={() => setSelected(row)}>{row.payer_name}<span className="mt-1 block text-xs font-normal">Open application / Assigning</span></button> },
    { key: "provider", header: "Provider Name", render: () => info.providerName },
    { key: "status", header: "Status", render: (row) => <div>{row.sheet_status || <StatusBadge status={row.status} />}{row.sheet_status ? <span className="mt-1 block text-xs text-muted-foreground">Current: {row.status.replace(/_/g, " ")}</span> : null}</div> },
    { key: "submitted", header: "Submission Date", render: (row) => row.sheet_submission_date || formatDate(row.submitted_date) },
    { key: "turnaround", header: "Turnaround Time", render: (row) => row.turnaround_time || (row.payer_stated_processing_days ? `${row.payer_stated_processing_days} days` : "Not provided") },
    { key: "remarks", header: "Remarks", className: "min-w-48 whitespace-pre-wrap break-words align-top", render: (row) => row.remarks || "Not provided" },
    { key: "followup", header: "Follow-up Date & Remarks", className: "min-w-64 whitespace-pre-wrap break-words align-top", render: (row) => <>{row.followup_remarks || "Not provided"}{row.next_followup_date ? <p className="mt-2 font-medium">Next: {formatDate(row.next_followup_date)}</p> : null}</> },
  ];
  return <SectionCard title="Remarks & application status" description={`${info.total} payer-level application records. Full sheet remarks and follow-up history, without truncation.`} noPadding>
    {info.reported !== info.total ? <p className="border-b border-border bg-accent p-4 text-xs text-accent-foreground">{info.providerName} has {info.reported} applications in the summary totals, but only {info.total} payer rows have been uploaded. Upload {info.providerName}’s own status sheet (Payer, Status, Submission Date, Turnaround Time, Remarks, Follow-up) on the Import page to show every payer here.</p> : null}
    <DataTable className="rounded-none border-0" columns={columns} rows={rows} empty={<EmptyState title="No payer-level rows imported" description="Import this provider’s detailed status sheet to populate payer names, dates, remarks and follow-ups. No payer records are created from summary counts." />} />
    {query.hasNextPage ? <Button className="m-4" variant="outline" size="sm" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>{query.isFetchingNextPage ? "Loading…" : "Load more payer rows"}</Button> : null}
    <ApplicationDrawer application={selected} open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)} />
  </SectionCard>;
}