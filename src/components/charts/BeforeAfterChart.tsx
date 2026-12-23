import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { EMISSION_UNIT } from "@/lib/emission/constants";

import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chartStyle";

/** Two bars comparing the before and after readings. */
export function BeforeAfterChart({ before, after }: { before: number; after: number }) {
  const data = [
    { name: "Before", value: before, color: "var(--chart-2)" },
    { name: "After", value: after, color: "var(--chart-1)" },
  ];
  return (
    <div className="h-64 w-full" data-testid="before-after-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} />
          <YAxis tick={AXIS_TICK} width={52} label={{ value: EMISSION_UNIT, angle: -90, position: "insideLeft", style: AXIS_TICK }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="value" name="Reading" maxBarSize={96} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
            <LabelList dataKey="value" position="top" style={{ fontSize: 12, fill: "var(--foreground)" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
