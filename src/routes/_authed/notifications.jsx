import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bell, Check, RefreshCw } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import StatusBadge from "@/components/shared/StatusBadge";
import PriorityFlag from "@/components/shared/PriorityFlag";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { refreshAutomations } from "@/lib/server-fns";
import { formatDateTime } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/notifications")({
  head: () => ({ meta: [{ title: "Notifications · Credentialing Tracker" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const data = useTracker();
  const [running, setRunning] = useState(false);
  const runAutomation = useServerFn(refreshAutomations);

  const open = data.notifications
    .filter((note) => !note.cleared)
    .sort((a, b) => (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0));
  const cleared = data.notifications.filter((note) => note.cleared).slice(0, 12);

  const run = async () => {
    setRunning(true);
    try {
      const result = await runAutomation({});
      await data.refresh();
      toast.success(`Checked ${result.evaluated} alerts · ${result.created} new · ${result.cleared} cleared`);
    } catch {
      toast.error("Could not run the alert check.");
    } finally {
      setRunning(false);
    }
  };

  const clear = async (note) => {
    await data.update("Notification", note.id, { cleared: true }, `Cleared alert: ${note.title}`);
  };

  if (data.loading) {
    return (
      <>
        <PageHeader title="Notifications" description="High-priority alerts that clear themselves when resolved." />
        <PageSkeleton rows={4} />
      </>
    );
  }

  return (
    <div className="animate-fade-rise">
      <PageHeader
        title="Notifications"
        description="High-priority alerts clear automatically when the missing item is uploaded or marked not applicable."
        actions={
          <Button variant="outline" size="sm" onClick={run} disabled={running}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${running ? "animate-spin" : ""}`} />
            {running ? "Checking…" : "Check alerts now"}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <SectionCard className="lg:col-span-8" title={`Open alerts (${open.length})`} description="Highest priority first" noPadding>
          {open.length ? (
            <ul className="divide-y divide-border">
              {open.map((note) => (
                <li key={note.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {note.priority === "high" ? <PriorityFlag priority="high" /> : <PriorityFlag priority="normal" label="Normal" />}
                      <p className="text-[13px] font-medium text-foreground">{note.title}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{note.message}</p>
                    {note.days_missing ? (
                      <p className="mt-0.5 text-[11px] text-primary">Missing {note.days_missing} days</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {note.link ? (
                      <Button variant="ghost" size="sm" className="h-7 text-[11px]" asChild>
                        <Link to={note.link}>Open</Link>
                      </Button>
                    ) : null}
                    <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => clear(note)}>
                      <Check className="mr-1 h-3 w-3" />
                      Clear
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Bell} title="No open alerts" description="Everything required is in place." />
          )}
        </SectionCard>

        <SectionCard className="lg:col-span-4" title="How alerts work" description="Nothing to configure here">
          <ul className="space-y-3 text-xs text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">Missing items</span> raise a high-priority alert naming the exact
              document or portal, and clear the moment it is uploaded or marked not applicable.
            </li>
            <li>
              <span className="font-medium text-foreground">Escalation</span> goes to the manager when an item stays missing past
              the threshold set in Settings.
            </li>
            <li>
              <span className="font-medium text-foreground">Follow-ups</span> past their next date raise an alert for the assigned
              rep.
            </li>
            <li>
              <span className="font-medium text-foreground">Expiry</span> alerts fire at 90, 60, 30 and 7 days before a licence,
              DEA, malpractice or CAQH date.
            </li>
          </ul>
          <div className="mt-4 rounded-lg bg-secondary p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Recently cleared</p>
            <ul className="mt-1.5 space-y-1.5">
              {cleared.map((note) => (
                <li key={note.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-muted-foreground">{note.title}</span>
                  <StatusBadge status="available" label="Cleared" />
                </li>
              ))}
              {!cleared.length ? <li className="text-[11px] text-muted-foreground">None yet.</li> : null}
            </ul>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}