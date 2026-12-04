import { AlertTriangle, CheckCircle2, Clock, FileText, XCircle, Circle, MinusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const META = {
  // applications
  not_started: { label: "Not started", tone: "bg-secondary text-muted-foreground border-border", Icon: Circle },
  submitted: { label: "Submitted", tone: "bg-blue-50 text-blue-700 border-blue-200", Icon: FileText },
  in_process: { label: "In process", tone: "bg-amber-50 text-amber-700 border-amber-200", Icon: Clock },
  pending: { label: "Pending", tone: "bg-orange-50 text-orange-700 border-orange-200", Icon: Clock },
  panel_closed: { label: "Panel closed", tone: "bg-gray-100 text-gray-600 border-gray-200", Icon: MinusCircle },
  out_of_state: { label: "Out of state", tone: "bg-slate-100 text-slate-600 border-slate-200", Icon: MinusCircle },
  approved: { label: "Approved", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 },
  denied: { label: "Denied", tone: "bg-red-100 text-red-800 border-red-300", Icon: XCircle },
  withdrawn: { label: "Withdrawn", tone: "bg-slate-100 text-slate-500 border-slate-200", Icon: MinusCircle },
  // readiness
  good_to_go: { label: "Good to go", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 },
  blocked: { label: "Blocked", tone: "bg-red-50 text-red-700 border-red-200", Icon: AlertTriangle },
  intake_pending: { label: "Intake pending", tone: "bg-secondary text-muted-foreground border-border", Icon: Circle },
  // requests
  request_sent: { label: "Request sent", tone: "bg-blue-50 text-blue-700 border-blue-200", Icon: FileText },
  no_response: { label: "No response", tone: "bg-red-50 text-red-700 border-red-200", Icon: AlertTriangle },
  received: { label: "Received", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 },
  // checklist / portals
  available: { label: "Available", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 },
  missing: { label: "Missing", tone: "bg-red-50 text-red-700 border-red-200", Icon: AlertTriangle },
  required_not_available: {
    label: "Required, not available",
    tone: "bg-red-50 text-red-700 border-red-200",
    Icon: AlertTriangle,
  },
  not_required: { label: "Not required", tone: "bg-secondary text-muted-foreground border-border", Icon: MinusCircle },
  not_applicable: { label: "Not applicable", tone: "bg-secondary text-muted-foreground border-border", Icon: MinusCircle },
};

export const statusMeta = (status) =>
  META[status] ?? { label: status || "Unknown", tone: "bg-secondary text-muted-foreground border-border", Icon: Circle };

export default function StatusBadge({ status, label, className, size = "sm" }) {
  const meta = statusMeta(status);
  const Icon = meta.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        meta.tone,
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {label ?? meta.label}
    </span>
  );
}