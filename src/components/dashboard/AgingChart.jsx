import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "@/components/charts/ChartTip";

export default function AgingChart({ rows }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={rows} margin={{ top: 16, right: 4, left: -22, bottom: 0 }}>
        <CartesianGrid stroke="#F1F5F9" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#6B7280" }} axisLine={false} tickLine={false} interval={0} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTip />} cursor={{ fill: "#F9FAFB" }} />
        <Bar dataKey="value" name="Open applications" radius={[4, 4, 0, 0]}>
          {rows.map((row) => <Cell key={row.name} fill={row.color} />)}
          <LabelList dataKey="value" position="top" style={{ fontSize: 11, fill: "#111827", fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}