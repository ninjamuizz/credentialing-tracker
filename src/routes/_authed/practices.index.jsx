import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2 } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { OPEN_STATUSES, providerReadiness } from "@/lib/tracker";

export const Route = createFileRoute("/_authed/practices/")({
  head: () => ({ meta: [{ title: "Practices · Credentialing Tracker" }] }),
  component: PracticesPage,
});

function PracticesPage() {
  const data = useTracker();
  const role = useAppRole();
  const navigate = useNavigate();

  const rows = useMemo(() => {
    const scoped = role === "client" ? data.practices.filter((p) => p.id === data.user?.practice_id) : data.practices;
    return scoped.map((practice) => {
      const providers = data.providers.filter((provider) => provider.practice_id === practice.id);
      const readiness = providers.map((provider) => providerReadiness(provider.id, data));
      const apps = data.applications.filter((app) => providers.some((provider) => provider.id === app.provider_id));
      return {
        ...practice,
        providers: providers.length,
        goodToGo: readiness.filter((row) => row.status === "good_to_go").length,
        blocked: readiness.filter((row) => row.status === "blocked").length,
        open: apps.filter((app) => OPEN_STATUSES.includes(app.status)).length,
        approved: apps.filter((app) => app.status === "approved").length,
      };
    });
  }, [data, role]);

  if (data.loading) {
    return (
      <>
        <PageHeader title="Practices" description="Billing groups and the providers inside them." />
        <PageSkeleton rows={3} />
      </>
    );
  }

  return (
    <div className="animate-fade-rise">
      <PageHeader title="Practices" description="Billing groups and the providers inside them." />

      {rows.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((practice) => (
            <button
              key={practice.id}
              type="button"
              onClick={() => navigate({ to: "/practices/$practiceId", params: { practiceId: practice.id } })}
              className="card-surface p-4 text-left transition-shadow hover:shadow-[0_4px_16px_rgba(16,24,40,0.08)]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="h-4 w-4" />
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-[14px] font-semibold leading-snug text-foreground">{practice.name}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {practice.state || "No state"} · {practice.contact_name || "No contact"}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Providers</p>
                  <p className="text-sm font-semibold text-foreground">{practice.providers}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Ready</p>
                  <p className="text-sm font-semibold text-emerald-600">{practice.goodToGo}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Blocked</p>
                  <p className="text-sm font-semibold text-primary">{practice.blocked}</p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {practice.open} open · {practice.approved} approved applications
              </p>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="No practices yet"
          description="Practices are created on import or when a provider is added."
          action={
            <Button size="sm" asChild>
              <a href="/import">Add a practice</a>
            </Button>
          }
        />
      )}
    </div>
  );
}