import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardCheck,
  FileCheck2,
  MessageSquare,
  BarChart3,
  Bell,
  Upload,
  UserPlus,
  KeyRound,
  ScrollText,
  Settings,
  Bot,
} from "lucide-react";

const ALL = ["admin", "manager", "rep", "viewer", "client"];
const STAFF = ALL;
const OPS = ALL;
const LEADS = ["admin", "manager"];

export const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", to: "/", icon: LayoutDashboard, roles: ALL },
      { label: "Providers", to: "/providers", icon: Users, roles: ALL },
      { label: "Practices", to: "/practices", icon: Building2, roles: ALL },
      { label: "Application assistant", to: "/assistant", icon: Bot, roles: LEADS },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Readiness", to: "/readiness", icon: ClipboardCheck, roles: STAFF },
      { label: "Credentialing", to: "/credentialing", icon: FileCheck2, roles: STAFF },
      { label: "Follow-ups", to: "/follow-ups", icon: MessageSquare, roles: OPS },
      { label: "Assigning", to: "/assigning", icon: ClipboardCheck, roles: OPS },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Reports", to: "/reports", icon: BarChart3, roles: LEADS },
      { label: "Practice report", to: "/practice-report", icon: FileCheck2, roles: LEADS },
      { label: "Pending report", to: "/pending-report", icon: FileCheck2, roles: LEADS },
      { label: "Activity log", to: "/audit-log", icon: ScrollText, roles: LEADS },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Notifications", to: "/notifications", icon: Bell, roles: ALL },
      { label: "Import", to: "/import", icon: Upload, roles: LEADS },
      { label: "Import providers", to: "/import-providers", icon: UserPlus, roles: LEADS },
      { label: "Portal logins", to: "/portal-logins", icon: KeyRound, roles: ALL },
      { label: "Settings", to: "/settings", icon: Settings, roles: LEADS },
    ],
  },
];