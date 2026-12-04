import { useTracker } from "@/lib/TrackerContext";
import useProviderSheet from "@/hooks/useProviderSheet";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";

export default function ProviderInsurances({ providerId }) {
  const data = useTracker();
  const query = useProviderSheet(providerId);
  const intake = data.targets.filter((target) => target.provider_id === providerId);
  const rows = query.data?.pages.flatMap((page) => page.items) || [];
  return <SectionCard className="lg:col-span-8" title="Selected insurances" description="The application list is authoritative. Previously entered intake selections are identified separately.">
    {query.isPending ? <p className="text-xs text-muted-foreground">Loading payer applications…</p> : null}
    {query.error ? <p role="alert" className="text-xs text-destructive">{query.error.message}</p> : null}
    {query.data ? <p className="mb-3 text-xs font-medium">{query.data.pages[0].total} payer-level applications · {query.data.pages[0].reported} reported in the summary</p> : null}
    <ul className="divide-y divide-border">{rows.map((app) => <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-medium">{app.payer_name}</p><p className="text-xs text-muted-foreground">{app.state} · {app.line_of_business}{app.source_file_uri ? " · Status sheet" : " · Application record"}</p></div><StatusBadge status={app.status} /></li>)}</ul>
    {!rows.length && query.data ? <p className="py-3 text-xs text-muted-foreground">No payer-level sheet has been imported for this provider. A summary total cannot identify the individual insurances.</p> : null}
    {query.hasNextPage ? <Button size="sm" variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>Load more insurances</Button> : null}
    {intake.length ? <div className="mt-4 border-t border-border pt-3"><h3 className="text-xs font-semibold">Previously entered intake selections</h3><p className="mt-1 text-xs text-muted-foreground">These are selections, not additional submitted applications.</p><ul className="mt-2 space-y-1">{intake.map((target) => <li className="text-xs" key={target.id}>{target.payer_name} · {target.state || "No state"}</li>)}</ul></div> : null}
  </SectionCard>;
}