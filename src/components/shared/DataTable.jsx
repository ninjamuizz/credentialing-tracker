import { cn } from "@/lib/utils";
import EmptyState from "@/components/shared/EmptyState";

export default function DataTable({
  columns,
  rows,
  rowKey = "id",
  onRowClick,
  empty,
  className,
  compact = false,
}) {
  return (
    <div className={cn("min-w-0 max-w-full overflow-hidden rounded-xl border border-border bg-card", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/70 text-left">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
                    col.headerClassName,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row[rowKey] ?? index}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b border-border/70 last:border-0 transition-colors",
                  onRowClick && "cursor-pointer hover:bg-secondary/60",
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(compact ? "px-4 py-2.5" : "px-4 py-3", "align-middle", col.className)}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? (
        empty ?? <EmptyState title="Nothing here yet" description="Records will appear here as they are added." />
      ) : null}
    </div>
  );
}