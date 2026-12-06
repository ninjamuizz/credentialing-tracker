import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "@/components/charts/ChartTip";

export const STACKS = [
  { key: "approved", label: "Approved", color: "#059669" },
  { key: "review", label: "With payer", color: "#2563EB" },
  { key: "pending", label: "Pending", color: "#EA580C" },
  { key: "notStarted", label: "Not started", color: "#94A3B8" },
  { key: "closed", label: "Closed / denied", color: "#D1D5DB" },
];

export default function StackedBreakdown({ rows, labelWidth = 150 }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, rows.length * 30 + 40)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#F1F5F9" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" width={labelWidth} tick={{ fontSize: 11, fill: "#374151" }} axisLine={false} tickLine={false}
          tickFormatter={(value) => (value.length > 22 ? `${value.slice(0, 21)}…` : value)} />
        <Tooltip content={<ChartTip />} cursor={{ fill: "#F9FAFB" }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
        {STACKS.map((stack, index) => (
          <Bar key={stack.key} dataKey={stack.key} name={stack.label} stackId="s" fill={stack.color} barSize={16}
            radius={index === STACKS.length - 1 ? [0, 4, 4, 0] : 0} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}