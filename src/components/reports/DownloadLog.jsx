import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import SectionCard from "@/components/shared/SectionCard";
import EmptyState from "@/components/shared/EmptyState";

export const DOWNLOAD_LOG_KEY = ["practice-report-downloads"];

const when = (value) => new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

export default function DownloadLog({ entity = "PracticeReport" }) {
  const { data, isLoading } = useQuery({
    queryKey: [...DOWNLOAD_LOG_KEY, entity],
    queryFn: () => base44.entities.AuditLog.filter({ entity, action: "export" }, { sort: "-created_date", limit: 10 }),
  });
  const items = data?.items || [];
  return (
    <SectionCard title="Download log" description="The last 10 times this report was downloaded">
      {isLoading ? <p className="text-xs text-muted-foreground">Loading…</p> : items.length ? (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div>
                <p className="font-medium text-foreground">{item.actor || item.actor_email}</p>
                <p className="text-xs text-muted-foreground">{item.summary}</p>
              </div>
              <span className="text-xs text-muted-foreground">{when(item.created_date)}</span>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Not downloaded yet" description="Each download is recorded here with who did it and when." />}
    </SectionCard>
  );
}