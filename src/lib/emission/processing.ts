// DATA PROCESSING
// ---------------
// Helpers that turn the raw table into clean, time-ordered numbers a model
// can use.
import { MODEL_FEATURES } from "./constants";
import type { EmissionRecord, FeatureKey } from "./types";

/** Returns a copy sorted from oldest to newest reading. */
export function sortByTime(records: EmissionRecord[]): EmissionRecord[] {
  return [...records].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

/** All readings of one facility, oldest first. */
export function getFacilityRecords(records: EmissionRecord[], facilityId: string): EmissionRecord[] {
  return sortByTime(records.filter((r) => r.facilityId === facilityId));
}

/** True when every value the models need is a real number. */
export function isUsableRecord(record: EmissionRecord): boolean {
  const required = [
    record.fuelConsumption,
    record.equipmentTemperature,
    record.operatingLoad,
    record.windSpeed,
    record.humidity,
    record.ambientTemperature,
    record.nox,
    record.sox,
    record.pm,
  ];
  return required.every((v) => Number.isFinite(v)) && !Number.isNaN(Date.parse(record.timestamp));
}

/**
 * Operating pressure is optional ("where relevant"). When a reading has no
 * pressure we fill in the facility's average pressure, or 0 when the facility
 * never reports pressure. A column that is the same in every row carries no
 * information, so the model automatically gives it zero weight.
 */
export function averagePressure(records: EmissionRecord[]): number {
  const values = records
    .map((r) => r.operatingPressure)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function getFeatureValue(
  record: EmissionRecord,
  key: FeatureKey,
  pressureFallback: number,
): number {
  if (key === "operatingPressure") return record.operatingPressure ?? pressureFallback;
  return record[key];
}

/** Model inputs for one reading, in the fixed MODEL_FEATURES order. */
export function toFeatureVector(record: EmissionRecord, pressureFallback: number): number[] {
  return MODEL_FEATURES.map((f) => getFeatureValue(record, f.key, pressureFallback));
}

/** Typical gap between readings in minutes (the "demonstration time interval"). */
export function medianIntervalMinutes(records: EmissionRecord[]): number {
  const gaps: number[] = [];
  for (let i = 1; i < records.length; i++) {
    const current = records[i];
    const previous = records[i - 1];
    if (!current || !previous) continue;
    const gap = (Date.parse(current.timestamp) - Date.parse(previous.timestamp)) / 60000;
    if (gap > 0) gaps.push(gap);
  }
  if (gaps.length === 0) return 60;
  return Math.round(percentile(gaps, 50));
}

/** The value below which `p` percent of the numbers fall (p from 0 to 100). */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (clampPercent(p) / 100) * (sorted.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  const lowerValue = sorted[lower] ?? 0;
  const upperValue = sorted[upper] ?? lowerValue;
  return lowerValue + (upperValue - lowerValue) * (position - lower);
}

/** What percent of the numbers are at or below `value` (0 to 100). */
export function percentileRank(values: number[], value: number): number {
  if (values.length === 0) return 0;
  const count = values.filter((v) => v <= value).length;
  return (count / values.length) * 100;
}

function clampPercent(p: number): number {
  return Math.min(100, Math.max(0, p));
}
