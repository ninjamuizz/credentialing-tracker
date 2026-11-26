import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const TYPE_LABEL = {
  provider: "Provider",
  practice: "Practice",
  payer: "Payer",
  application: "Application",
};

export default function GlobalSearch({ open, onOpenChange, records = [] }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return records.slice(0, 6);
    return records
      .filter((record) =>
        [record.title, record.subtitle, ...(record.keywords ?? [])]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term)),
      )
      .slice(0, 12);
  }, [query, records]);

  const go = (record) => {
    onOpenChange(false);
    if (record?.to) navigate({ to: record.to, params: record.params });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search providers, practices, NPIs, payers, reference numbers…"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="max-h-[320px] overflow-y-auto p-2 scrollbar-thin">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {query ? `No matches for “${query}”.` : "Start typing to search."}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((record, index) => (
                <li key={`${record.type}-${record.id ?? index}`}>
                  <button
                    type="button"
                    onClick={() => go(record)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-secondary",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">{record.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{record.subtitle}</span>
                    </span>
                    <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {TYPE_LABEL[record.type] ?? record.type}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}