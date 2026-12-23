// FEATURE IMPORTANCE (EXPLAINABLE AI)
// -----------------------------------
// Because the inputs were standardised before training, each coefficient says
// "how much the prediction changes when this input moves by one typical step".
// That makes coefficients directly comparable, so:
//
//   importance of an input = |its coefficient| / sum of all |coefficients|
//
// We also explain ONE prediction: for the latest reading, each input pushes
// the prediction up or down by  coefficient x standardised value.
//
// IMPORTANT: these are patterns the model found in the data (associations).
// They are not proof of a physical cause.
import { MODEL_FEATURES } from "./constants";
import type { LinearModel } from "./regression";
import type { FeatureKey } from "./types";

export interface FeatureImportance {
  key: FeatureKey;
  label: string;
  /** Share of the model's total weight, 0-100. */
  importancePct: number;
  /** Standardised coefficient (sign shows direction). */
  coefficient: number;
  /** Whether a higher input goes with a higher or lower prediction. */
  direction: "raises" | "lowers" | "none";
}

export interface FeatureContribution {
  key: FeatureKey;
  label: string;
  /** Latest input value. */
  value: number;
  /** Training average of this input. */
  average: number;
  /** How much this input moves the prediction away from the average (mg/Nm³). */
  contribution: number;
}

/** Global importance of every input for one trained model, largest first. */
export function computeFeatureImportance(model: LinearModel): FeatureImportance[] {
  const totalWeight = model.coefficients.reduce((sum, c) => sum + Math.abs(c), 0);
  return MODEL_FEATURES.map((feature, j) => {
    const coefficient = model.coefficients[j] ?? 0;
    const importancePct = totalWeight > 0 ? (Math.abs(coefficient) / totalWeight) * 100 : 0;
    const direction: FeatureImportance["direction"] =
      importancePct < 0.5 ? "none" : coefficient > 0 ? "raises" : "lowers";
    return { key: feature.key, label: feature.label, importancePct, coefficient, direction };
  }).sort((a, b) => b.importancePct - a.importancePct);
}

/** Explains a single prediction: how far each input pushes it up or down. */
export function computeContributions(model: LinearModel, inputs: number[]): FeatureContribution[] {
  return MODEL_FEATURES.map((feature, j) => {
    const value = inputs[j] ?? 0;
    const average = model.means[j] ?? 0;
    const standardised = (value - average) / (model.stds[j] ?? 1);
    return {
      key: feature.key,
      label: feature.label,
      value,
      average,
      contribution: (model.coefficients[j] ?? 0) * standardised,
    };
  }).sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
}
