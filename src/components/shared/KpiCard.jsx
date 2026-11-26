import { cn } from "@/lib/utils";

const TONES = {
  default: "bg-secondary text-foreground",
  danger: "bg-primary text-primary-foreground",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  info: "bg-blue-50 text-blue-700",
};

export default function KpiCard({ label, value, hint, icon: Icon, tone = "default", onClick }) {
  return (
    <div
      className={cn(
        "card-surface p-4 transition-shadow",
        onClick && "cursor-pointer hover:shadow-[0_4px_16px_rgba(16,24,40,0.08)]",
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {Icon ? (
          <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", TONES[tone])}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-2xl font-semibold leading-none text-foreground">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}