import SectionCard from "@/components/shared/SectionCard";

export default function PracticeReportTable({ rows }) {
  return (
    <SectionCard title="Applications per practice" description="Totals, how many were submitted, and why the pending ones are pending" noPadding>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-medium">Practice</th>
              <th className="px-3 py-2.5 font-medium">Total</th>
              <th className="px-3 py-2.5 font-medium">Submitted</th>
              <th className="px-3 py-2.5 font-medium">Approved</th>
              <th className="px-3 py-2.5 font-medium">Pending</th>
              <th className="px-3 py-2.5 font-medium">Panel closed</th>
              <th className="px-5 py-2.5 font-medium">Why pending</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border align-top last:border-0">
                <td className="px-5 py-3 font-medium text-foreground">{row.name}</td>
                <td className="px-3 py-3">{row.total}</td>
                <td className="px-3 py-3">{row.submitted}</td>
                <td className="px-3 py-3">{row.approved}</td>
                <td className="px-3 py-3 font-semibold text-primary">{row.pending}</td>
                <td className="px-3 py-3 text-muted-foreground">{row.panelClosed}</td>
                <td className="px-5 py-3 text-xs text-muted-foreground">
                  {row.reasons.length ? row.reasons.map(([reason, n]) => <div key={reason}>{reason}: <span className="font-medium text-foreground">{n}</span></div>) : "Nothing pending"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}