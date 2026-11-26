import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PriorityFlag({ priority = "normal", label, className }) {
  if (priority === "high") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground",
          className,
        )}
      >
        <AlertTriangle className="h-3 w-3" />
        {label ?? "High priority"}
      </span>
    );
  }
  if (priority === "good") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700",
          className,
        )}
      >
        <CheckCircle2 className="h-3 w-3" />
        {label ?? "Good to go"}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground",
        className,
      )}
    >
      <Info className="h-3 w-3" />
      {label ?? "Normal"}
    </span>
  );
}