import { useEffect, useMemo, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, LogOut, Menu, Search, ShieldCheck } from "lucide-react";
import { NAV_GROUPS } from "@/lib/navigation";
import { ROLE_LABEL, useAppRole } from "@/lib/roles";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import GlobalSearch from "@/components/layout/GlobalSearch";
import { useTracker } from "@/lib/TrackerContext";
import usePageViewLog from "@/hooks/usePageViewLog";

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <ShieldCheck className="h-[18px] w-[18px]" />
      </span>
      <span className="leading-tight">
        <span className="block text-[13px] font-semibold tracking-tight text-foreground">
          Credentialing Tracker
        </span>
        <span className="block text-[11px] text-muted-foreground">LinxMD operations</span>
      </span>
    </div>
  );
}

function NavList({ role, pathname, onNavigate }) {
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4 scrollbar-thin">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => item.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      {active ? (
                        <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-primary" />
                      ) : null}
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export default function AppShell({ children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const role = useAppRole();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(localStorage.getItem("sidebar-collapsed") === "1"), []);
  const toggleSidebar = () => {
    localStorage.setItem("sidebar-collapsed", collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };
  const { notifications, providers, practices, payers, applications } = useTracker();
  usePageViewLog();
  const notificationCount = notifications.filter((note) => !note.cleared).length;

  const searchRecords = useMemo(() => {
    const practiceName = (id) => practices.find((item) => item.id === id)?.name || "";
    return [
      ...providers.map((provider) => ({
        type: "provider",
        id: provider.id,
        title: `${provider.full_name}${provider.credentials ? `, ${provider.credentials}` : ""}`,
        subtitle: [practiceName(provider.practice_id), provider.states?.[0], provider.npi ? `NPI ${provider.npi}` : ""]
          .filter(Boolean)
          .join(" · "),
        to: "/providers/$providerId",
        params: { providerId: provider.id },
        keywords: [provider.npi, provider.caqh_id, provider.email, provider.assigned_rep],
      })),
      ...practices.map((practice) => ({
        type: "practice",
        id: practice.id,
        title: practice.name,
        subtitle: [practice.state, practice.email].filter(Boolean).join(" · "),
        to: "/practices/$practiceId",
        params: { practiceId: practice.id },
        keywords: [practice.legal_name, practice.contact_name],
      })),
      ...payers.map((payer) => ({
        type: "payer",
        id: payer.id,
        title: payer.name,
        subtitle: [payer.type, payer.portal_name].filter(Boolean).join(" · "),
        to: "/credentialing",
        keywords: [payer.portal_name],
      })),
      ...applications
        .filter((app) => app.reference_number)
        .map((app) => ({
          type: "application",
          id: app.id,
          title: `${app.payer_name} · ${app.reference_number}`,
          subtitle: providers.find((provider) => provider.id === app.provider_id)?.full_name || "",
          to: "/credentialing",
          keywords: [app.reference_number],
        })),
    ];
  }, [providers, practices, payers, applications]);

  const initials = (user?.full_name || user?.email || "?")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border bg-card", !collapsed && "lg:flex")}>
        <div className="flex h-16 items-center border-b border-border px-4">
          <BrandMark />
        </div>
        <NavList role={role} pathname={pathname} />
        <div className="border-t border-border px-3 py-3">
          <div className="flex items-center gap-2 rounded-md bg-secondary px-3 py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-foreground">{user?.full_name || user?.email}</p>
              <p className="text-[11px] text-muted-foreground">{ROLE_LABEL[role]}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className={cn(!collapsed && "lg:pl-[248px]")}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[264px] p-0">
                <div className="flex h-16 items-center border-b border-border px-4">
                  <BrandMark />
                </div>
                <NavList role={role} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
              title={collapsed ? "Open sidebar" : "Close sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </Button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:w-[280px] sm:justify-start sm:gap-2 sm:px-3"
            >
              <Search className="h-4 w-4" />
              <span className="hidden text-[13px] sm:inline">Search providers, NPIs, payers…</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to="/notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {notificationCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {notificationCount}
                </span>
              ) : null}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-secondary"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-[12px] font-medium leading-tight text-foreground">
                      {user?.full_name || "Signed in"}
                    </span>
                    <span className="block text-[11px] leading-tight text-muted-foreground">{ROLE_LABEL[role]}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                  {user?.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings">Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => logout()} className="text-primary focus:text-primary">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className={cn("mx-auto w-full px-4", collapsed ? "max-w-none" : "max-w-[1400px]", "py-6 sm:px-6 lg:py-8")}>{children}</main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} records={searchRecords} />
    </div>
  );
}