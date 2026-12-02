import { useMemo, useState } from "react";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/shared/StatusBadge";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { useTracker } from "@/lib/TrackerContext";
import { providerApplications, providerReadiness, formatDate } from "@/lib/tracker";
import { syncLinxmdProvider } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/providers/$providerId")({
  head: () => ({ meta: [{ title: "Provider · Credentialing Tracker" }] }),
  component: ProviderLayout,
});

function ProviderLayout() {
  const { providerId } = Route.useParams();
  const data = useTracker();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [syncing, setSyncing] = useState(false);
  const sync = useServerFn(syncLinxmdProvider);

  const provider = data.providers.find((item) => item.id === providerId);
  const practice = data.practices.find((item) => item.id === provider?.practice_id);
  const readiness = useMemo(
    () => (provider ? providerReadiness(provider.id, data) : null),
    [provider, data],
  );

  const portfolio = useMemo(() => {
    const real = providerApplications(providerId, data);
    if (real.length) {
      const c = {};
      real.forEach((app) => (c[app.status] = (c[app.status] || 0) + 1));
      return {
        total: real.length,
        approved: c.approved || 0,
        pending: c.pending || 0,
        submitted: c.submitted || 0,
        rejected: c.denied || 0,
        suspended: c.suspended || 0,
      };
    }
    const total = Number(provider?.app_total || 0);
    if (
      !total &&
      !provider?.app_approved &&
      !provider?.app_pending &&
      !provider?.app_submitted &&
      !provider?.app_rejected &&
      !provider?.app_suspended
    )
      return null;
    return {
      total,
      approved: Number(provider?.app_approved || 0),
      pending: Number(provider?.app_pending || 0),
      submitted: Number(provider?.app_submitted || 0),
      rejected: Number(provider?.app_rejected || 0),
      suspended: Number(provider?.app_suspended || 0),
    };
  }, [provider, providerId, data]);

  if (data.loading) return <PageSkeleton rows={5} />;
  if (!provider) {
    return (
      <EmptyState
        title="Provider not found"
        description="This provider may have been removed."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/providers">Back to providers</Link>
          </Button>
        }
      />
    );
  }

  const base = `/providers/${provider.id}`;
  const tabs = [
    { label: "Overview", to: base },
    { label: "Readiness", to: `${base}/readiness`, count: readiness?.missingCount || null },
    { label: "Credentialing", to: `${base}/credentialing` },
    { label: "Documents", to: `${base}/documents` },
    { label: "Follow-ups", to: `${base}/followups` },
    { label: "Timeline", to: `${base}/timeline` },
  ];

  const linxmdUrl = provider.linxmd_profile_url || data.settings?.linxmd_base_url || "https://mylinxmd.com";

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await sync({ data: { providerId: provider.id } });
      toast(result.message, {
        description: result.required?.length ? result.required.join(" · ") : undefined,
        duration: 8000,
      });
    } catch {
      toast.error("Could not reach the sync service.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="animate-fade-rise">
      <Link
        to="/providers"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All providers
      </Link>

      <div className="card-surface p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
              {provider.full_name?.split(" ").map((part) => part[0]).slice(0, 2).join("")}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-foreground">
                  {provider.full_name}
                  {provider.credentials ? `, ${provider.credentials}` : ""}
                </h1>
                {readiness ? <StatusBadge status={readiness.status} /> : null}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {provider.specialty || "—"} ·{" "}
                {practice ? (
                  <Link
                    to="/practices/$practiceId"
                    params={{ practiceId: practice.id }}
                    className="text-primary hover:underline"
                  >
                    {practice.name}
                  </Link>
                ) : (
                  "No practice"
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span>NPI {provider.npi || "—"}</span>
                <span>CAQH {provider.caqh_id || "—"}</span>
                <span>{(provider.states || []).join(", ") || "—"}</span>
                <span>Rep {provider.assigned_rep || "unassigned"}</span>
                {provider.intake_submitted_date ? (
                  <span>Intake {formatDate(provider.intake_submitted_date)}</span>
                ) : null}
              </div>
              {portfolio ? (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-medium text-foreground">{portfolio.total} applications</span>
                  <span className="text-emerald-600">{portfolio.approved} approved</span>
                  <span className="text-orange-600">{portfolio.pending} pending</span>
                  <span className="text-blue-600">{portfolio.submitted} submitted</span>
                  <span className="text-red-600">{portfolio.rejected} rejected</span>
                  <span className="text-purple-600">{portfolio.suspended} suspended</span>
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
              {syncing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
              Sync from LinxMD
            </Button>
            <Button size="sm" asChild>
              <a href={linxmdUrl} target="_blank" rel="noopener noreferrer">
                Open in LinxMD
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>

        <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-border pb-0 scrollbar-thin">
          {tabs.map((tab) => {
            const active = tab.to === base ? pathname === base : pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                {tab.count ? (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {tab.count}
                  </span>
                ) : null}
                {active ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" /> : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-4">
        <Outlet />
      </div>
    </div>
  );
}