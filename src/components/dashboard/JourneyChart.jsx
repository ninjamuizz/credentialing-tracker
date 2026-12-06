import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "@/components/charts/ChartTip";

export default function JourneyChart({ months }) {
  const today = months.find((m, i) => !m.future && months[i + 1]?.future)?.label;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={months} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#F1F5F9" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTip />} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
        {today ? <ReferenceLine x={today} stroke="#111827" strokeDasharray="3 3" label={{ value: "Today", fontSize: 10, fill: "#111827", position: "top" }} /> : null}
        <Bar dataKey="submitted" name="Submitted" fill="#CBD5E1" radius={[3, 3, 0, 0]} barSize={14} />
        <Bar dataKey="approved" name="Approved" fill="#059669" radius={[3, 3, 0, 0]} barSize={14} />
        <Bar dataKey="projected" name="Expected approvals" fill="#A7F3D0" radius={[3, 3, 0, 0]} barSize={14} />
        <Line dataKey="actualLine" name="Total approved" stroke="#059669" strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
        <Line dataKey="forecastLine" name="Forecast total" stroke="#059669" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
      </ComposedChart>
    </ResponsiveContainer>
  );
}