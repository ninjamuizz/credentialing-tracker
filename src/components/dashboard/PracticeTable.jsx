import { Link } from "@tanstack/react-router";

export default function PracticeTable({ rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-border text-[11px] text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Practice</th>
            <th className="py-2 pr-3 font-medium">Apps</th>
            <th className="py-2 pr-3 font-medium">Approval rate</th>
            <th className="py-2 font-medium">What is holding it up</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.key}>
              <td className="py-2 pr-3 font-medium text-foreground">
                <Link to="/practices/$practiceId" params={{ practiceId: row.key }} className="hover:text-primary">{row.name}</Link>
              </td>
              <td className="py-2 pr-3 text-muted-foreground">{row.total}</td>
              <td className="py-2 pr-3">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${row.approvalRate}%` }} />
                  </div>
                  <span className="text-muted-foreground">{row.approvalRate}%</span>
                </div>
              </td>
              <td className="py-2 text-muted-foreground">{row.topBlocker || "Nothing blocking, with payers"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}