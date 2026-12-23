import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EMISSION_UNIT } from "@/lib/emission/constants";
import type { FeatureContribution } from "@/lib/emission/explainability";

import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chartStyle";

/**
 * For the latest prediction: how much each input pushes the predicted value
 * above (right) or below (left) the model's average prediction.
 */
export function ContributionChart({ contributions }: { contributions: FeatureContribution[] }) {
  return (
    <div className="h-80 w-full" data-testid="contribution-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={contributions} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }}>
          <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} />
          <YAxis type="category" dataKey="label" tick={AXIS_TICK} width={150} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "var(--muted)" }}
            formatter={(value) => [
              `${typeof value === "number" ? value.toFixed(2) : String(value)} ${EMISSION_UNIT}`,
              "Effect on prediction",
            ]}
          />
          <ReferenceLine x={0} stroke="var(--muted-foreground)" />
          <Bar dataKey="contribution" radius={3} isAnimationActive={false}>
            {contributions.map((item) => (
              <Cell key={item.key} fill={item.contribution >= 0 ? "var(--chart-5)" : "var(--chart-1)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
