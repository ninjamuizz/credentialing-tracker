import { formatDateTime } from "@/lib/tracker";
import { cn } from "@/lib/utils";

const TONE = {
  default: "bg-border",
  red: "bg-primary",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  blue: "bg-blue-500",
};

export default function Timeline({ items = [], emptyLabel = "Nothing recorded yet." }) {
  if (!items.length) {
    return <p className="py-6 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {items.map((item, index) => (
        <li key={item.id || index} className="relative">
          <span
            className={cn(
              "absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-card",
              TONE[item.tone] || TONE.default,
            )}
          />
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[13px] font-medium text-foreground">{item.title}</p>
            <p className="text-[11px] text-muted-foreground">{formatDateTime(item.date)}</p>
          </div>
          {item.description ? (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{item.description}</p>
          ) : null}
          {item.meta ? <div className="mt-1.5">{item.meta}</div> : null}
        </li>
      ))}
    </ol>
  );
}