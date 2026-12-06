const Stage = ({ eyebrow, title, rows, tone }) => (
  <div className={`rounded-lg border p-3 ${tone}`}>
    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{eyebrow}</p>
    <p className="mt-0.5 text-[13px] font-semibold text-foreground">{title}</p>
    <dl className="mt-2 space-y-1">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between text-xs">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

export default function JourneySummary({ snap, journey }) {
  return (
    <div className="space-y-2.5">
      <Stage eyebrow="Where we were" title="90 days ago" tone="border-border bg-secondary/60"
        rows={[["Approved", snap.then.approved], ["In pipeline", snap.then.pipeline]]} />
      <Stage eyebrow="Where we are" title="Today" tone="border-border bg-card"
        rows={[["Approved", snap.now.approved], ["Open applications", snap.now.pipeline], ["Avg days to approval", journey.avgTurnaround]]} />
      <Stage eyebrow="Where we will be" title="Next 3 months" tone="border-emerald-200 bg-emerald-50/60"
        rows={[["Expected approvals", journey.projectedTotal], ["Approved total by then", snap.now.approved + journey.projectedTotal], ["Past expected date, chase now", journey.overdue]]} />
    </div>
  );
}