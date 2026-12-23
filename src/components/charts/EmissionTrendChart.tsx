import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { EMISSION_UNIT, POLLUTANTS, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatShortTime, formatTimestamp } from "@/lib/emission/format";
import type { EmissionRecord } from "@/lib/emission/types";

import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chartStyle";

/** NOx, SOx and PM readings of one facility over time. */
export function EmissionTrendChart({ records }: { records: EmissionRecord[] }) {
  return (
    <div className="h-72 w-full" data-testid="emission-trend-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={records} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="timestamp" tickFormatter={formatShortTime} tick={AXIS_TICK} minTickGap={48} />
          <YAxis tick={AXIS_TICK} width={48} label={{ value: EMISSION_UNIT, angle: -90, position: "insideLeft", style: AXIS_TICK }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(label) => formatTimestamp(String(label))} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {POLLUTANTS.map((p) => (
            <Line
              key={p}
              type="monotone"
              dataKey={p}
              name={POLLUTANT_INFO[p].label}
              stroke={POLLUTANT_INFO[p].color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
