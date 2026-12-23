// RECOMMENDATION LOGIC (RULE-BASED, TRANSPARENT)
// ----------------------------------------------
// No AI is used here. Each suggestion comes from a simple IF-THEN rule that
// anyone can read below. Every rule compares the facility with ITS OWN
// history in the loaded dataset. No regulatory limits are used.
//
// Rules, for each pollutant:
//   A. RISING      - the model predicts an increase for the next interval.
//   B. HIGH INPUT  - a related operating input is in the upper part of the
//                    facility's own range.
//   C. UPPER RANGE - the predicted value is in the upper part of the
//                    facility's own history for that pollutant.
//   D. MODEL LINK  - the input the model weights most is currently pushing
//                    the prediction upwards.
//
// These are decision-support suggestions for qualified engineers to review.
// The software never controls any equipment.
import { EMISSION_UNIT, POLLUTANT_INFO, featureLabel, featureUnit } from "./constants";
import { formatNumber, formatSignedPercent } from "./format";
import type { PollutantForecast } from "./prediction";
import { averagePressure, getFeatureValue, percentile, percentileRank } from "./processing";
import type { EmissionRecord, FeatureKey, Pollutant } from "./types";

/** Prototype setting: "upper part of the range" = top quarter of own history. */
export const UPPER_RANGE_PERCENTILE = 75;

export interface Recommendation {
  id: string;
  pollutant: Pollutant;
  /** Which rule produced this suggestion (shown to the user). */
  rule: string;
  concern: string;
  relevantInputs: { label: string; value: string }[];
  action: string;
  reason: string;
  /** True for the "nothing flagged" fallback. */
  routine: boolean;
}

/** The suggested actions for each pollutant and rule. */
const ACTIONS: Record<
  Pollutant,
  {
    rising: { action: string; reason: string };
    highInput: { feature: FeatureKey; action: string; reason: string };
    upperRange: { action: string; reason: string };
  }
> = {
  nox: {
    rising: {
      action: "Review combustion conditions.",
      reason:
        "NOx formation is commonly linked to combustion temperature and air-fuel conditions, so a predicted rise is a prompt to check them.",
    },
    highInput: {
      feature: "equipmentTemperature",
      action: "Inspect burner operation.",
      reason:
        "Equipment temperature is in the upper part of this facility's own range, and burner condition influences flame temperature.",
    },
    upperRange: {
      action: "Evaluate applicable NOx control systems.",
      reason:
        "The predicted value sits in the upper part of this facility's own history, so the condition of any installed NOx controls is worth reviewing.",
    },
  },
  sox: {
    rising: {
      action: "Inspect applicable flue-gas treatment systems.",
      reason:
        "A predicted rise in SOx is a prompt to confirm that any installed flue-gas treatment is operating as intended.",
    },
    highInput: {
      feature: "fuelConsumption",
      action: "Review fuel sulphur content.",
      reason:
        "Fuel consumption is in the upper part of this facility's own range, and SOx comes mainly from sulphur in the fuel.",
    },
    upperRange: {
      action: "Evaluate desulphurisation requirements.",
      reason:
        "The predicted value sits in the upper part of this facility's own history, so desulphurisation needs are worth reviewing.",
    },
  },
  pm: {
    rising: {
      action: "Inspect dust collection systems.",
      reason:
        "A predicted rise in particulate matter is a prompt to check that dust collection equipment is working properly.",
    },
    highInput: {
      feature: "operatingLoad",
      action: "Review filtration equipment.",
      reason:
        "Operating load is in the upper part of this facility's own range, which places more demand on filters.",
    },
    upperRange: {
      action: "Evaluate particulate-control performance.",
      reason:
        "The predicted value sits in the upper part of this facility's own history, so particulate-control performance is worth reviewing.",
    },
  },
};

/** Inputs an engineer can act on (weather cannot be adjusted). */
const OPERATIONAL_FEATURES: FeatureKey[] = [
  "fuelConsumption",
  "operatingLoad",
  "equipmentTemperature",
  "operatingPressure",
];

/**
 * Produces the recommendations for one pollutant at one facility.
 * @param facilityRecords readings of ONE facility, oldest first
 */
export function generateRecommendations(
  pollutant: Pollutant,
  forecast: PollutantForecast,
  facilityRecords: EmissionRecord[],
): Recommendation[] {
  const latest = facilityRecords[facilityRecords.length - 1];
  if (!latest) return [];

  const label = POLLUTANT_INFO[pollutant].label;
  const actions = ACTIONS[pollutant];
  const pressureFallback = averagePressure(facilityRecords);
  const history = facilityRecords.map((r) => r[pollutant]).filter((v) => Number.isFinite(v));
  const recommendations: Recommendation[] = [];

  const predictionInputs = [
    { label: `Latest ${label} reading`, value: `${formatNumber(forecast.latestValue)} ${EMISSION_UNIT}` },
    { label: `Predicted ${label} (next interval)`, value: `${formatNumber(forecast.nextValue)} ${EMISSION_UNIT}` },
    { label: "Predicted change", value: formatSignedPercent(forecast.changePct) },
  ];

  // Rule A: the model predicts an increase.
  if (forecast.direction === "increase") {
    recommendations.push({
      id: `${pollutant}-rising`,
      pollutant,
      rule: "Rule A: predicted increase",
      concern: `${label} is predicted to rise by ${formatSignedPercent(forecast.changePct)} in the next interval.`,
      relevantInputs: predictionInputs,
      action: actions.rising.action,
      reason: actions.rising.reason,
      routine: false,
    });
  }

  // Rule B: a related operating input is high for this facility.
  const inputKey = actions.highInput.feature;
  const inputValue = getFeatureValue(latest, inputKey, pressureFallback);
  const inputHistory = facilityRecords.map((r) => getFeatureValue(r, inputKey, pressureFallback));
  const inputUpperLimit = percentile(inputHistory, UPPER_RANGE_PERCENTILE);
  if (inputValue >= inputUpperLimit && inputHistory.length > 1) {
    recommendations.push({
      id: `${pollutant}-high-input`,
      pollutant,
      rule: "Rule B: related input in upper range",
      concern: `${featureLabel(inputKey)} is in the upper part of this facility's own range.`,
      relevantInputs: [
        { label: `Latest ${featureLabel(inputKey).toLowerCase()}`, value: `${formatNumber(inputValue)} ${featureUnit(inputKey)}` },
        { label: "Top-quarter level for this facility", value: `${formatNumber(inputUpperLimit)} ${featureUnit(inputKey)}` },
      ],
      action: actions.highInput.action,
      reason: actions.highInput.reason,
      routine: false,
    });
  }

  // Rule C: the predicted value is high compared with the facility's own history.
  const pollutantUpperLimit = percentile(history, UPPER_RANGE_PERCENTILE);
  if (forecast.nextValue >= pollutantUpperLimit && history.length > 1) {
    recommendations.push({
      id: `${pollutant}-upper-range`,
      pollutant,
      rule: "Rule C: prediction in upper range",
      concern: `Predicted ${label} is higher than ${formatNumber(percentileRank(history, forecast.nextValue), 0)}% of this facility's past readings.`,
      relevantInputs: [
        { label: `Predicted ${label} (next interval)`, value: `${formatNumber(forecast.nextValue)} ${EMISSION_UNIT}` },
        { label: "Top-quarter level for this facility", value: `${formatNumber(pollutantUpperLimit)} ${EMISSION_UNIT}` },
      ],
      action: actions.upperRange.action,
      reason: actions.upperRange.reason,
      routine: false,
    });
  }

  // Rule D: the model's most important operational input is pushing upwards.
  const topOperational = forecast.importance.find((f) => OPERATIONAL_FEATURES.includes(f.key));
  const contribution = forecast.contributions.find((c) => c.key === topOperational?.key);
  if (
    topOperational &&
    contribution &&
    contribution.contribution > 0 &&
    topOperational.key !== inputKey &&
    recommendations.length > 0
  ) {
    recommendations.push({
      id: `${pollutant}-model-link`,
      pollutant,
      rule: "Rule D: most influential operating input",
      concern: `${topOperational.label} is the operating input the model weights most for ${label}, and its latest value pushes the prediction upwards.`,
      relevantInputs: [
        { label: `Latest ${topOperational.label.toLowerCase()}`, value: `${formatNumber(contribution.value)} ${featureUnit(topOperational.key)}` },
        { label: "Training average", value: `${formatNumber(contribution.average)} ${featureUnit(topOperational.key)}` },
        { label: "Model weight", value: `${formatNumber(topOperational.importancePct, 0)}%` },
      ],
      action: `Review recent ${topOperational.label.toLowerCase()} records and operating settings.`,
      reason:
        "This is a pattern the model found in the data, not a proven cause. It indicates where an engineer may wish to look first.",
      routine: false,
    });
  }

  // Fallback: nothing flagged.
  if (recommendations.length === 0) {
    recommendations.push({
      id: `${pollutant}-routine`,
      pollutant,
      rule: "No rule triggered",
      concern: `No rise is predicted for ${label}, and the prediction is within this facility's usual range.`,
      relevantInputs: predictionInputs,
      action: "Continue routine monitoring.",
      reason: "None of the prototype rules were triggered by the selected data.",
      routine: true,
    });
  }

  return recommendations;
}
