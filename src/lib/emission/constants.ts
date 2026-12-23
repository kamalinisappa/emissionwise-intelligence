// Fixed lists and labels used by every page.
import type { FeatureKey, Pollutant } from "./types";

export const INDUSTRIES = [
  "Oil and gas",
  "Thermal power plant",
  "Cement",
  "Steel",
  "Chemical",
  "Manufacturing",
] as const;

export const POLLUTANTS: Pollutant[] = ["nox", "sox", "pm"];

export const EMISSION_UNIT = "mg/Nm³";

export const POLLUTANT_INFO: Record<
  Pollutant,
  { label: string; fullName: string; color: string }
> = {
  nox: { label: "NOx", fullName: "Nitrogen oxides", color: "var(--chart-2)" },
  sox: { label: "SOx", fullName: "Sulphur oxides", color: "var(--chart-3)" },
  pm: { label: "PM", fullName: "Particulate matter", color: "var(--chart-4)" },
};

/**
 * The input variables given to each regression model, in a fixed order.
 * Wind direction is left out on purpose: it is a circular value (359° is next
 * to 0°), which a plain linear model cannot use directly.
 */
export const MODEL_FEATURES: {
  key: FeatureKey;
  label: string;
  unit: string;
  group: "Operational" | "Weather";
}[] = [
  { key: "fuelConsumption", label: "Fuel consumption", unit: "t/h", group: "Operational" },
  { key: "operatingLoad", label: "Operating load", unit: "%", group: "Operational" },
  { key: "equipmentTemperature", label: "Equipment temperature", unit: "°C", group: "Operational" },
  { key: "operatingPressure", label: "Operating pressure", unit: "bar", group: "Operational" },
  { key: "windSpeed", label: "Wind speed", unit: "m/s", group: "Weather" },
  { key: "humidity", label: "Humidity", unit: "%", group: "Weather" },
  { key: "ambientTemperature", label: "Ambient temperature", unit: "°C", group: "Weather" },
];

export function featureLabel(key: FeatureKey): string {
  return MODEL_FEATURES.find((f) => f.key === key)?.label ?? key;
}

export function featureUnit(key: FeatureKey): string {
  return MODEL_FEATURES.find((f) => f.key === key)?.unit ?? "";
}

/** The exact prototype disclaimer shown across the app. */
export const PROTOTYPE_NOTICE =
  "Prototype demonstration using simulated industrial data. No live industrial sensors or actual ONGC systems are connected.";
