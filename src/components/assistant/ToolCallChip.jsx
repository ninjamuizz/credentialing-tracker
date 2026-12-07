import { CheckCircle2, Loader2, XCircle } from "lucide-react";

const RUNNING = ["pending", "running", "in_progress"];
const FAILED = ["failed", "error"];

export default function ToolCallChip({ toolCall }) {
  const running = RUNNING.includes(toolCall.status);
  const failed = FAILED.includes(toolCall.status);
  const Icon = running ? Loader2 : failed ? XCircle : CheckCircle2;
  const label = running ? "Looking up applications" : failed ? "Lookup failed" : "Checked applications";
  return (
    <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground">
      <Icon className={running ? "h-3 w-3 animate-spin" : failed ? "h-3 w-3 text-primary" : "h-3 w-3 text-emerald-600"} />
      {label}
    </span>
  );
}