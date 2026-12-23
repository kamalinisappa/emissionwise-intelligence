// Shared data types used across the whole EmissionWise application.

/** The three pollutants the prototype predicts. */
export type Pollutant = "nox" | "sox" | "pm";

/** Model input variables (wind direction is stored but not used by the model). */
export type FeatureKey =
  | "fuelConsumption"
  | "operatingLoad"
  | "equipmentTemperature"
  | "operatingPressure"
  | "windSpeed"
  | "humidity"
  | "ambientTemperature";

/** One timestamped row of industrial data. */
export interface EmissionRecord {
  // General
  timestamp: string; // ISO 8601, e.g. 2026-12-01T00:00:00.000Z
  industry: string;
  facilityId: string;
  equipmentType: string;
  // Operational data
  fuelConsumption: number; // t/h
  equipmentTemperature: number; // °C
  operatingLoad: number; // % of rated load
  operatingPressure: number | null; // bar (null where not relevant)
  // Environmental data
  windSpeed: number; // m/s
  windDirection: number; // degrees, 0-360
  humidity: number; // %
  ambientTemperature: number; // °C
  // Emission data (mg/Nm³)
  nox: number;
  sox: number;
  pm: number;
}

/** Where the dataset currently shown in the app came from. */
export interface DataSourceInfo {
  kind: "demo" | "uploaded";
  label: string;
}
