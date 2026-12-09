import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { OWNER_COLORS } from "@/lib/analytics";
import { repsLabel } from "@/lib/tracker";
import AssignFixButton from "@/components/dashboard/AssignFixButton";

export default function FixPriorityList({ rows, providers, practices, canAssign }) {
  const [shown, setShown] = useState(12);
  if (!rows.length) return <p className="py-6 text-center text-xs text-muted-foreground">Nothing for us to fix: every open application is with the payer.</p>;
  return (
    <div>
      <ul className="divide-y divide-border">
        {rows.slice(0, shown).map(({ app, blocker, age }, index) => {
          const provider = providers.find((item) => item.id === app.provider_id);
          const practice = practices.find((item) => item.id === provider?.practice_id);
          return (
            <li key={app.id} className="flex items-start gap-3 py-2.5">
              <span className="mt-0.5 w-5 shrink-0 text-[11px] font-semibold text-muted-foreground">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <Link to="/providers/$providerId/credentialing" params={{ providerId: app.provider_id }} className="text-[13px] font-medium text-foreground hover:text-primary">
                  {provider?.full_name || "Unknown provider"} · {app.payer_name}
                </Link>
                <p className="text-[11px] text-muted-foreground">{practice?.name || "No practice"}{app.state ? ` · ${app.state}` : ""}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{app.remarks || app.followup_remarks || "No remarks yet, add one"}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" style={{ background: OWNER_COLORS[blocker.owner] }}>{blocker.label}</span>
                <span className="text-[11px] text-muted-foreground">{app.submitted_date ? `${age} days open` : "Not submitted"}</span>
                {canAssign ? (
                  <>
                    <span className="max-w-[220px] truncate text-[11px] text-muted-foreground">{repsLabel(app)}</span>
                    <AssignFixButton app={app} blocker={blocker} providerName={provider?.full_name || "Unknown provider"} />
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > shown ? (
        <div className="mt-2 flex justify-center">
          <Button variant="outline" size="sm" onClick={() => setShown(shown + 12)}>Show more ({rows.length - shown} left)</Button>
        </div>
      ) : null}
    </div>
  );
}