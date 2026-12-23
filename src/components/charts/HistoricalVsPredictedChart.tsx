import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EMISSION_UNIT, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatShortTime, formatTimestamp } from "@/lib/emission/format";
import type { PollutantForecast } from "@/lib/emission/prediction";

import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chartStyle";

/** How many of the most recent points to draw (keeps the chart readable). */
const POINTS_SHOWN = 72;

/** Measured values against the model's predictions, plus the next-interval point. */
export function HistoricalVsPredictedChart({ forecast }: { forecast: PollutantForecast }) {
  const info = POLLUTANT_INFO[forecast.pollutant];
  const data = forecast.series.slice(-POINTS_SHOWN);
  const testStartVisible = data.some((point) => point.timestamp === forecast.firstTestTimestamp);

  return (
    <div className="h-80 w-full" data-testid="historical-vs-predicted-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="timestamp" tickFormatter={formatShortTime} tick={AXIS_TICK} minTickGap={48} />
          <YAxis
            tick={AXIS_TICK}
            width={52}
            domain={["auto", "auto"]}
            label={{ value: EMISSION_UNIT, angle: -90, position: "insideLeft", style: AXIS_TICK }}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(label) => formatTimestamp(String(label))}
            formatter={(value) => (typeof value === "number" ? value.toFixed(1) : String(value))}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {testStartVisible && (
            <ReferenceLine
              x={forecast.firstTestTimestamp}
              stroke="var(--muted-foreground)"
              strokeDasharray="4 4"
              label={{ value: "Test period starts", position: "insideTopLeft", fontSize: 11, fill: "var(--muted-foreground)" }}
            />
          )}
          <ReferenceLine
            x={forecast.nextTimestamp}
            stroke="var(--chart-1)"
            strokeDasharray="2 4"
            label={{ value: "Next interval", position: "insideTopRight", fontSize: 11, fill: "var(--chart-1)" }}
          />
          <Line
            type="monotone"
            dataKey="actual"
            name={`Historical ${info.label}`}
            stroke={info.color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            name={`Predicted ${info.label}`}
            stroke="var(--chart-1)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
