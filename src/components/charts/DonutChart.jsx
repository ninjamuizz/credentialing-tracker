import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import ChartTip from "@/components/charts/ChartTip";
import { cn } from "@/lib/utils";

export default function DonutChart({ data, centerValue, centerLabel, height = 190, className }) {
  const total = data.reduce((sum, item) => sum + (item.value || 0), 0);
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center", className)}>
      <div className="relative mx-auto w-full max-w-[190px]">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={total ? data : [{ name: "No data", value: 1, color: "#F3F4F6" }]}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="94%"
              paddingAngle={total ? 2 : 0}
              stroke="none"
            >
              {(total ? data : [{ color: "#F3F4F6" }]).map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Pie>
            {total ? <Tooltip content={<ChartTip />} /> : null}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-foreground">{centerValue ?? total}</span>
          {centerLabel ? (
            <span className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">{centerLabel}</span>
          ) : null}
        </div>
      </div>
      <ul className="flex-1 space-y-2">
        {data.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
              {item.name}
            </span>
            <span className="font-semibold text-foreground">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}