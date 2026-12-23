import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { FeatureImportance } from "@/lib/emission/explainability";

import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chartStyle";

/** Horizontal bars: share of the model's total weight given to each input. */
export function FeatureImportanceChart({ importance }: { importance: FeatureImportance[] }) {
  return (
    <div className="h-80 w-full" data-testid="feature-importance-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={importance} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }}>
          <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} unit="%" domain={[0, "auto"]} />
          <YAxis type="category" dataKey="label" tick={AXIS_TICK} width={150} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "var(--muted)" }}
            formatter={(value) => [`${typeof value === "number" ? value.toFixed(1) : String(value)}%`, "Model weight"]}
          />
          <Bar dataKey="importancePct" fill="var(--chart-1)" radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
