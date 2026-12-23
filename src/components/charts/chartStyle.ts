// Shared look for all Recharts charts so they match the app's colours.
export const AXIS_TICK = { fontSize: 12, fill: "var(--muted-foreground)" } as const;
export const GRID_STROKE = "var(--border)";
export const TOOLTIP_STYLE = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--foreground)",
} as const;
