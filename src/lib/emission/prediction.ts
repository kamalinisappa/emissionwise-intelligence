// PREDICTION PIPELINE
// -------------------
// Builds one forecast for one pollutant at one facility:
//
//   1. Take the facility's readings in time order and drop unusable rows.
//   2. Pair each reading's inputs (time t) with the pollutant value of the
//      NEXT reading (time t + 1). The model therefore learns to look one
//      time interval ahead.
//   3. Time-ordered split: the first 80% of pairs train the model, the last
//      20% test it. We never shuffle, so the model is always tested on data
//      that comes after its training data, like a real forecast.
//   4. Measure the error on the test part (MAE and RMSE).
//   5. Feed the latest reading into the model to predict the next interval.
import { computeContributions, computeFeatureImportance } from "./explainability";
import type { FeatureContribution, FeatureImportance } from "./explainability";
import { averagePressure, isUsableRecord, medianIntervalMinutes, toFeatureVector } from "./processing";
import {
  meanAbsoluteError,
  predictWithModel,
  rootMeanSquaredError,
  trainLinearRegression,
} from "./regression";
import type { LinearModel } from "./regression";
import type { EmissionRecord, Pollutant } from "./types";

/** Share of the data used for training (the rest is used for testing). */
export const TRAIN_FRACTION = 0.8;
/** Fewer pairs than this is too little to train and test a model sensibly. */
export const MIN_TRAINING_PAIRS = 30;
/**
 * Prototype display setting: a predicted change of more than 3% up or down is
 * called an "increase" or "decrease". This is NOT a regulatory threshold.
 */
export const TREND_THRESHOLD_PCT = 3;

export type TrendDirection = "increase" | "decrease" | "stable";

export interface SeriesPoint {
  timestamp: string;
  actual: number | null;
  predicted: number | null;
  split: "train" | "test" | "future";
}

export interface PollutantForecast {
  pollutant: Pollutant;
  model: LinearModel;
  usedRecords: number;
  skippedRecords: number;
  trainSize: number;
  testSize: number;
  /** Errors measured on the test part only. */
  mae: number;
  rmse: number;
  /** MAE of the simplest possible guess: "next value = current value". */
  baselineMae: number;
  /** Actual vs predicted for every training/test pair, plus the future point. */
  series: SeriesPoint[];
  firstTestTimestamp: string;
  intervalMinutes: number;
  latestTimestamp: string;
  latestValue: number;
  nextTimestamp: string;
  nextValue: number;
  changePct: number;
  direction: TrendDirection;
  importance: FeatureImportance[];
  contributions: FeatureContribution[];
}

export type ForecastResult =
  | { ok: true; forecast: PollutantForecast }
  | { ok: false; reason: string };

/**
 * Trains, tests and applies the model for one pollutant.
 * @param facilityRecords readings of ONE facility, oldest first
 */
export function buildForecast(facilityRecords: EmissionRecord[], pollutant: Pollutant): ForecastResult {
  // 1. Input validation: keep only rows with complete numeric values.
  const usable = facilityRecords.filter(isUsableRecord);
  const skippedRecords = facilityRecords.length - usable.length;
  const pairCount = usable.length - 1;
  if (pairCount < MIN_TRAINING_PAIRS) {
    return {
      ok: false,
      reason: `At least ${MIN_TRAINING_PAIRS + 1} valid readings are needed to train and test a model. This facility has ${usable.length}.`,
    };
  }

  // 2. Build (inputs at time t) -> (pollutant at time t + 1) pairs.
  const pressureFallback = averagePressure(usable);
  const inputs: number[][] = [];
  const targets: number[] = [];
  const targetTimestamps: string[] = [];
  for (let i = 0; i < pairCount; i++) {
    const current = usable[i];
    const next = usable[i + 1];
    if (!current || !next) continue;
    inputs.push(toFeatureVector(current, pressureFallback));
    targets.push(next[pollutant]);
    targetTimestamps.push(next.timestamp);
  }

  // 3. Time-ordered split (no shuffling).
  const trainSize = Math.floor(inputs.length * TRAIN_FRACTION);
  const testSize = inputs.length - trainSize;
  const model = trainLinearRegression(inputs.slice(0, trainSize), targets.slice(0, trainSize));

  // 4. Predict every pair and score the test part.
  const predictions = inputs.map((row) => Math.max(0, predictWithModel(model, row)));
  const testActual = targets.slice(trainSize);
  const testPredicted = predictions.slice(trainSize);
  const mae = meanAbsoluteError(testActual, testPredicted);
  const rmse = rootMeanSquaredError(testActual, testPredicted);

  // Simple comparison: guess that the next value equals the current value.
  const baselineGuess = usable.slice(trainSize, trainSize + testSize).map((r) => r[pollutant]);
  const baselineMae = meanAbsoluteError(testActual, baselineGuess);

  // 5. Predict the next interval from the latest reading.
  const latest = usable[usable.length - 1];
  if (!latest) return { ok: false, reason: "No valid readings found for this facility." };
  const latestInputs = toFeatureVector(latest, pressureFallback);
  const nextValue = Math.max(0, predictWithModel(model, latestInputs));
  const intervalMinutes = medianIntervalMinutes(usable);
  const nextTimestamp = new Date(
    Date.parse(latest.timestamp) + intervalMinutes * 60000,
  ).toISOString();

  const latestValue = latest[pollutant];
  const changePct = latestValue > 0 ? ((nextValue - latestValue) / latestValue) * 100 : 0;
  const direction: TrendDirection =
    changePct > TREND_THRESHOLD_PCT
      ? "increase"
      : changePct < -TREND_THRESHOLD_PCT
        ? "decrease"
        : "stable";

  const series: SeriesPoint[] = targets.map((actual, i) => ({
    timestamp: targetTimestamps[i] ?? "",
    actual,
    predicted: predictions[i] ?? null,
    split: i < trainSize ? "train" : "test",
  }));
  series.push({ timestamp: nextTimestamp, actual: null, predicted: nextValue, split: "future" });

  return {
    ok: true,
    forecast: {
      pollutant,
      model,
      usedRecords: usable.length,
      skippedRecords,
      trainSize,
      testSize,
      mae,
      rmse,
      baselineMae,
      series,
      firstTestTimestamp: targetTimestamps[trainSize] ?? nextTimestamp,
      intervalMinutes,
      latestTimestamp: latest.timestamp,
      latestValue,
      nextTimestamp,
      nextValue,
      changePct,
      direction,
      importance: computeFeatureImportance(model),
      contributions: computeContributions(model, latestInputs),
    },
  };
}
