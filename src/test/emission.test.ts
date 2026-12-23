// Tests for the calculation rules of EmissionWise.
import { describe, expect, it } from "vitest";

import { INDUSTRIES, POLLUTANTS } from "@/lib/emission/constants";
import { parseCsv, recordsToCsv } from "@/lib/emission/csv";
import { calculateReduction, parseReading } from "@/lib/emission/impact";
import { buildForecast, TRAIN_FRACTION } from "@/lib/emission/prediction";
import { getFacilityRecords } from "@/lib/emission/processing";
import { generateRecommendations } from "@/lib/emission/recommendations";
import { predictWithModel, trainLinearRegression } from "@/lib/emission/regression";
import { generateDemoDataset } from "@/lib/emission/syntheticData";

const demo = generateDemoDataset();
const facilityIds = [...new Set(demo.map((r) => r.facilityId))];

describe("impact verification", () => {
  it("uses ((Before - After) / Before) x 100", () => {
    const result = calculateReduction(200, 150);
    expect(result).toMatchObject({ ok: true, absoluteReduction: 50, percentageReduction: 25, outcome: "reduction" });
  });

  it("reports an increase as a negative reduction", () => {
    expect(calculateReduction(100, 120)).toMatchObject({ ok: true, percentageReduction: -20, outcome: "increase" });
  });

  it("refuses a zero before reading and invalid input", () => {
    expect(calculateReduction(0, 10).ok).toBe(false);
    expect(calculateReduction(-5, 1).ok).toBe(false);
    expect(calculateReduction(parseReading("abc"), 10).ok).toBe(false);
    expect(parseReading("  ")).toBeNull();
    expect(parseReading("12.5")).toBe(12.5);
  });
});

describe("demonstration dataset", () => {
  it("has at least 100 records per facility and covers every industry", () => {
    for (const id of facilityIds) {
      expect(getFacilityRecords(demo, id).length).toBeGreaterThanOrEqual(100);
    }
    expect(new Set(demo.map((r) => r.industry))).toEqual(new Set(INDUSTRIES));
  });

  it("is the same every time it is generated", () => {
    expect(generateDemoDataset()).toEqual(demo);
  });
});

describe("linear regression", () => {
  it("recovers a known linear relationship", () => {
    // y = 3 + 2a - b
    const X = Array.from({ length: 40 }, (_, i) => [i % 7, (i * 3) % 11]);
    const y = X.map(([a = 0, b = 0]) => 3 + 2 * a - b);
    const model = trainLinearRegression(X, y);
    expect(predictWithModel(model, [10, 4])).toBeCloseTo(19, 2);
  });
});

describe("prediction pipeline", () => {
  it("trains on the earlier 80% and tests on the later 20% for each pollutant", () => {
    const records = getFacilityRecords(demo, "OG-01");
    for (const pollutant of POLLUTANTS) {
      const result = buildForecast(records, pollutant);
      if (!result.ok) throw new Error(result.reason);
      const { forecast } = result;
      const pairs = records.length - 1;
      expect(forecast.trainSize).toBe(Math.floor(pairs * TRAIN_FRACTION));
      expect(forecast.testSize).toBe(pairs - forecast.trainSize);
      // Every training point is earlier than every test point.
      const lastTrain = forecast.series.filter((p) => p.split === "train").at(-1);
      expect(Date.parse(lastTrain?.timestamp ?? "")).toBeLessThan(Date.parse(forecast.firstTestTimestamp));
      // The prediction is for one interval after the latest reading.
      expect(Date.parse(forecast.nextTimestamp) - Date.parse(forecast.latestTimestamp)).toBe(60 * 60000);
      expect(forecast.mae).toBeGreaterThan(0);
      expect(forecast.rmse).toBeGreaterThanOrEqual(forecast.mae);
    }
  });

  it("refuses to predict from too little data", () => {
    expect(buildForecast(getFacilityRecords(demo, "OG-01").slice(0, 10), "nox").ok).toBe(false);
  });
});

describe("recommendation rules", () => {
  it("suggests the rising-trend action exactly when an increase is predicted", () => {
    let increases = 0;
    for (const id of facilityIds) {
      const records = getFacilityRecords(demo, id);
      for (const pollutant of POLLUTANTS) {
        const result = buildForecast(records, pollutant);
        if (!result.ok) throw new Error(result.reason);
        const list = generateRecommendations(pollutant, result.forecast, records);
        const hasRising = list.some((r) => r.id === `${pollutant}-rising`);
        expect(hasRising).toBe(result.forecast.direction === "increase");
        expect(list.length).toBeGreaterThan(0);
        expect(list.every((r) => r.pollutant === pollutant)).toBe(true);
        if (hasRising) increases++;
      }
    }
    expect(increases).toBeGreaterThan(0);
  });
});

describe("CSV import and export", () => {
  it("round-trips the dataset", () => {
    const sample = demo.slice(0, 50);
    const parsed = parseCsv(recordsToCsv(sample));
    expect(parsed.fileError).toBeNull();
    expect(parsed.invalidRowCount).toBe(0);
    expect(parsed.validRecords).toEqual(sample);
  });

  it("reports missing and invalid values and leaves those rows out", () => {
    const lines = recordsToCsv(demo.slice(0, 3)).split("\n");
    const header = lines[0] ?? "";
    const cells = (lines[2] ?? "").split(",");
    cells[12] = "abc"; // nox is not a number
    cells[4] = ""; // fuel consumption is missing
    const parsed = parseCsv([header, lines[1], cells.join(","), lines[3]].join("\n"));
    expect(parsed.validRecords).toHaveLength(2);
    expect(parsed.invalidRowCount).toBe(1);
    expect(parsed.issues.map((i) => `${i.row}:${i.column}:${i.problem}`).sort()).toEqual([
      "3:fuel_consumption:Missing value",
      "3:nox:Not a number",
    ]);
  });

  it("rejects a file with missing columns", () => {
    expect(parseCsv("timestamp,nox\n2026-01-01,5").fileError).toContain("Missing required column");
  });
});
