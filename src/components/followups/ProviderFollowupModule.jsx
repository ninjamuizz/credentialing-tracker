import { useState } from "react";
import { ChevronDown, Clock } from "lucide-react";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import StatusBadge from "@/components/shared/StatusBadge";
import PriorityFlag from "@/components/shared/PriorityFlag";
import { Button } from "@/components/ui/button";
import { formatDate, todayISO } from "@/lib/tracker";
import { cn } from "@/lib/utils";

export default function ProviderFollowupModule({ provider, practice, applications, onLog }) {
  const [open, setOpen] = useState(false);
  const overdue = applications.filter((app) => app.next_followup_date && app.next_followup_date < todayISO());
  const sorted = [...applications].sort((a, b) =>
    String(a.next_followup_date || "9999").localeCompare(String(b.next_followup_date || "9999")),
  );
  const hasOverdue = overdue.length > 0;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="card-surface">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-semibold text-foreground">{provider.full_name}</p>
            {hasOverdue ? <PriorityFlag priority="high" /> : null}
            <StatusBadge status={hasOverdue ? "blocked" : "good_to_go"} label={hasOverdue ? `${overdue.length} overdue` : "On track"} />
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {practice?.name || "No practice"} · {provider.specialty || "Specialty not set"} · Rep {provider.assigned_rep || "unassigned"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-[11px] text-muted-foreground">{applications.length} to follow up</span>
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open ? "rotate-180" : "")} />
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border">
          {sorted.length ? (
            <ul className="divide-y divide-border">
              {sorted.map((app) => {
                const late = app.next_followup_date && app.next_followup_date < todayISO();
                return (
                  <li key={app.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-medium text-foreground">{app.payer_name}</p>
                          <StatusBadge status={app.status} />
                          {late ? <PriorityFlag priority="high" label="Overdue" /> : null}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          last {formatDate(app.last_followup_date)} · next {formatDate(app.next_followup_date)}
                          {late ? " · overdue" : ""} · {app.assigned_rep || "unassigned"}
                        </p>
                        {app.remarks ? (
                          <p className="mt-2 whitespace-pre-wrap break-words text-xs text-foreground">
                            <span className="font-medium">Remarks: </span>
                            {app.remarks}
                          </p>
                        ) : null}
                        {app.followup_remarks ? (
                          <p className="mt-2 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                            <span className="font-medium">Follow-up history: </span>
                            {app.followup_remarks}
                          </p>
                        ) : null}
                      </div>
                      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => onLog(app)}>
                        Log follow-up
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-6 text-center text-xs text-muted-foreground">Nothing to follow up for this provider.</p>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}