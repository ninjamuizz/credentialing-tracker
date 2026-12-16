import SectionCard from "@/components/shared/SectionCard";
import EmptyState from "@/components/shared/EmptyState";

export default function PendingReportTable({ rows }) {
  if (!rows.length) return <EmptyState title="No pending applications" description="Every application has moved past pending." />;
  return (
    <SectionCard title={`Pending applications (${rows.length})`} description="Provider, practice, payer and why each one is pending" noPadding>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary text-left text-xs text-muted-foreground">
              {["#", "Provider", "Practice", "Payer", "State", "Pending reason", "Note"].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={`${row.provider}-${row.payer}-${i}`} className="border-b border-border align-top last:border-0">
                <td className="px-3 py-2.5 text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2.5 font-medium text-foreground">{row.provider}</td>
                <td className="px-3 py-2.5">{row.practice}</td>
                <td className="px-3 py-2.5">{row.payer}</td>
                <td className="px-3 py-2.5">{row.state}</td>
                <td className="px-3 py-2.5">{row.reason}</td>
                <td className="max-w-md px-3 py-2.5 text-xs text-muted-foreground">{row.note || "No note"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}