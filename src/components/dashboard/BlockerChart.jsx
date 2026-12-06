import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "@/components/charts/ChartTip";
import { OWNER_COLORS } from "@/lib/analytics";

export default function BlockerChart({ rows }) {
  return (
    <div>
      <ResponsiveContainer width="100%" height={Math.max(180, rows.length * 34)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11, fill: "#374151" }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTip />} cursor={{ fill: "#F9FAFB" }} />
          <Bar dataKey="value" name="Open applications" radius={[0, 4, 4, 0]} barSize={16}>
            {rows.map((row) => <Cell key={row.name} fill={row.color} />)}
            <LabelList dataKey="value" position="right" style={{ fontSize: 11, fill: "#111827", fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-2 flex flex-wrap gap-3">
        {Object.entries(OWNER_COLORS).map(([owner, color]) => (
          <span key={owner} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            {owner === "Dependency" ? "Waiting on another approval" : owner === "Payer" ? "With the payer" : `Fix: ${owner}`}
          </span>
        ))}
      </div>
    </div>
  );
}