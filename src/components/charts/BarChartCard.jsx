import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import ChartTip from "@/components/charts/ChartTip";

export default function BarChartCard({
  data,
  height = 220,
  layout = "vertical",
  color = "#DC2626",
  colorByPoint = false,
  valueKey = "value",
  nameKey = "name",
  showYAxis = true,
}) {
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout={layout}
        margin={{ top: 4, right: 8, left: vertical ? -16 : -20, bottom: 0 }}
        barCategoryGap="28%"
      >
        <CartesianGrid horizontal={!vertical} vertical={vertical} stroke="#F3F4F6" />
        {vertical ? (
          <>
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#6B7280" }}
            />
            <YAxis
              type="category"
              dataKey={nameKey}
              tickLine={false}
              axisLine={false}
              width={112}
              tick={{ fontSize: 11, fill: "#6B7280" }}
            />
          </>
        ) : (
          <>
            <XAxis
              dataKey={nameKey}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#6B7280" }}
              interval={0}
            />
            {showYAxis ? (
              <YAxis
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#6B7280" }}
              />
            ) : null}
          </>
        )}
        <Tooltip content={<ChartTip />} cursor={{ fill: "#F9FAFB" }} />
        <Bar dataKey={valueKey} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={34}>
          {data.map((entry, index) => (
            <Cell key={index} fill={colorByPoint ? entry.color ?? color : color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}