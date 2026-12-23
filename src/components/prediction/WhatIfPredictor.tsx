import { useState } from "react";

import { Note, Panel } from "@/components/common/Panel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EMISSION_UNIT, MODEL_FEATURES, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatNumber } from "@/lib/emission/format";
import type { PollutantForecast } from "@/lib/emission/prediction";
import { averagePressure, getFeatureValue } from "@/lib/emission/processing";
import { predictWithModel } from "@/lib/emission/regression";
import type { EmissionRecord, FeatureKey } from "@/lib/emission/types";

/** Allowed range of each input. Only physical limits, no regulatory values. */
const LIMITS: Record<FeatureKey, { min?: number; max?: number }> = {
  fuelConsumption: { min: 0 },
  operatingLoad: { min: 0, max: 100 },
  equipmentTemperature: {},
  operatingPressure: { min: 0 },
  windSpeed: { min: 0 },
  humidity: { min: 0, max: 100 },
  ambientTemperature: {},
};

/** INPUT VALIDATION: returns an error message, or null when the text is a usable number. */
export function validateInput(key: FeatureKey, text: string): string | null {
  if (text.trim() === "") return "Required";
  const value = Number(text);
  if (!Number.isFinite(value)) return "Enter a number";
  const { min, max } = LIMITS[key];
  if (min !== undefined && value < min) return `Must be ${min} or more`;
  if (max !== undefined && value > max) return `Must be ${max} or less`;
  return null;
}

/**
 * Lets the user type their own operating and weather values and see what the
 * trained model predicts for them.
 */
export function WhatIfPredictor({
  forecast,
  facilityRecords,
}: {
  forecast: PollutantForecast;
  facilityRecords: EmissionRecord[];
}) {
  const latest = facilityRecords[facilityRecords.length - 1];
  const pressureFallback = averagePressure(facilityRecords);
  // Pressure is only asked for when this facility reports it.
  const fields = MODEL_FEATURES.filter(
    (f) => f.key !== "operatingPressure" || (latest?.operatingPressure ?? null) !== null,
  );

  // Start from the latest reading.
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      MODEL_FEATURES.map((f) => [f.key, latest ? String(getFeatureValue(latest, f.key, pressureFallback)) : ""]),
    ),
  );

  const errors = fields.map((f) => ({ key: f.key, error: validateInput(f.key, texts[f.key] ?? "") }));
  const hasErrors = errors.some((e) => e.error !== null);
  const inputs = MODEL_FEATURES.map((f) =>
    fields.some((field) => field.key === f.key) ? Number(texts[f.key]) : pressureFallback,
  );
  const prediction = hasErrors ? null : Math.max(0, predictWithModel(forecast.model, inputs));
  const label = POLLUTANT_INFO[forecast.pollutant].label;

  return (
    <Panel
      title="Try your own inputs"
      description={`Change the values to see what the ${label} model predicts for the next interval. The fields start from the latest reading.`}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => {
          const error = errors.find((e) => e.key === field.key)?.error ?? null;
          const id = `whatif-${field.key}`;
          return (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={id}>
                {field.label} ({field.unit})
              </Label>
              <Input
                id={id}
                inputMode="decimal"
                value={texts[field.key] ?? ""}
                aria-invalid={error !== null}
                onChange={(event) => setTexts({ ...texts, [field.key]: event.target.value })}
              />
              {error && <p className="text-xs text-destructive">{error}</p>}
            </div>
          );
        })}
      </div>
      <div className="mt-4" data-testid="whatif-result">
        {prediction === null ? (
          <Note tone="caution">Correct the highlighted inputs to see a prediction.</Note>
        ) : (
          <Note>
            Predicted {label} for these inputs:{" "}
            <span className="font-semibold">
              {formatNumber(prediction)} {EMISSION_UNIT}
            </span>
            . Values far outside this facility's past range make the estimate less reliable.
          </Note>
        )}
      </div>
    </Panel>
  );
}
