// DATASET GENERATION
// ------------------
// Creates the SIMULATED demonstration dataset. Nothing here comes from a real
// plant. Each facility gets a "profile" (typical load, temperature, emission
// behaviour) and we simulate one reading per hour.
//
// The generator is seeded, so it always produces exactly the same numbers.
// That keeps charts, models and tests repeatable.
import type { EmissionRecord } from "./types";

/** How one simulated facility behaves. All values are invented for the demo. */
interface FacilityProfile {
  industry: string;
  facilityId: string;
  equipmentType: string;
  baseLoad: number; // average operating load (%)
  loadSwing: number; // size of the day/night load cycle (%)
  loadDrift: number; // slow change in load per hour (%)
  fuelPerLoad: number; // t/h of fuel per 1% load
  baseTemp: number; // equipment temperature at zero load (°C)
  tempPerLoad: number; // °C added per 1% load
  pressure: { base: number; perLoad: number } | null; // null = not relevant
  nox: { base: number; perTemp: number; perLoad: number; noise: number };
  sox: { base: number; perFuel: number; noise: number };
  pm: { base: number; perLoad: number; perHumidity: number; perWind: number; noise: number };
}

const FACILITY_PROFILES: FacilityProfile[] = [
  {
    industry: "Oil and gas", facilityId: "OG-01", equipmentType: "Gas turbine",
    baseLoad: 68, loadSwing: 12, loadDrift: 0.05, fuelPerLoad: 0.09, baseTemp: 420, tempPerLoad: 1.6,
    pressure: { base: 9, perLoad: 0.08 },
    nox: { base: 40, perTemp: 0.9, perLoad: 0.5, noise: 5 },
    sox: { base: 8, perFuel: 4.5, noise: 2 },
    pm: { base: 4, perLoad: 0.08, perHumidity: 0.03, perWind: 0.4, noise: 0.8 },
  },
  {
    industry: "Oil and gas", facilityId: "OG-02", equipmentType: "Fired process heater",
    baseLoad: 60, loadSwing: 10, loadDrift: -0.03, fuelPerLoad: 0.06, baseTemp: 310, tempPerLoad: 1.2,
    pressure: { base: 4, perLoad: 0.04 },
    nox: { base: 55, perTemp: 0.7, perLoad: 0.4, noise: 4 },
    sox: { base: 20, perFuel: 14, noise: 4 },
    pm: { base: 6, perLoad: 0.1, perHumidity: 0.04, perWind: 0.5, noise: 1 },
  },
  {
    industry: "Thermal power plant", facilityId: "TP-01", equipmentType: "Coal-fired boiler",
    baseLoad: 74, loadSwing: 14, loadDrift: 0.04, fuelPerLoad: 1.4, baseTemp: 480, tempPerLoad: 1.1,
    pressure: { base: 120, perLoad: 0.6 },
    nox: { base: 120, perTemp: 1.2, perLoad: 1.1, noise: 10 },
    sox: { base: 60, perFuel: 3.2, noise: 14 },
    pm: { base: 14, perLoad: 0.35, perHumidity: 0.08, perWind: 1.2, noise: 2.5 },
  },
  {
    industry: "Thermal power plant", facilityId: "TP-02", equipmentType: "Gas-fired boiler",
    baseLoad: 62, loadSwing: 16, loadDrift: 0, fuelPerLoad: 0.5, baseTemp: 430, tempPerLoad: 1.3,
    pressure: { base: 95, perLoad: 0.5 },
    nox: { base: 70, perTemp: 1.0, perLoad: 0.6, noise: 6 },
    sox: { base: 6, perFuel: 0.9, noise: 1.5 },
    pm: { base: 3, perLoad: 0.06, perHumidity: 0.02, perWind: 0.3, noise: 0.6 },
  },
  {
    industry: "Cement", facilityId: "CM-01", equipmentType: "Rotary kiln",
    baseLoad: 78, loadSwing: 8, loadDrift: 0.03, fuelPerLoad: 0.22, baseTemp: 1150, tempPerLoad: 3.2,
    pressure: null,
    nox: { base: 180, perTemp: 0.8, perLoad: 1.4, noise: 14 },
    sox: { base: 30, perFuel: 6.5, noise: 6 },
    pm: { base: 22, perLoad: 0.5, perHumidity: 0.1, perWind: 1.8, noise: 3.5 },
  },
  {
    industry: "Cement", facilityId: "CM-02", equipmentType: "Clinker cooler",
    baseLoad: 70, loadSwing: 9, loadDrift: -0.02, fuelPerLoad: 0.05, baseTemp: 240, tempPerLoad: 1.0,
    pressure: null,
    nox: { base: 25, perTemp: 0.4, perLoad: 0.25, noise: 3 },
    sox: { base: 5, perFuel: 3, noise: 1.2 },
    pm: { base: 28, perLoad: 0.6, perHumidity: 0.12, perWind: 2.2, noise: 4 },
  },
  {
    industry: "Steel", facilityId: "ST-01", equipmentType: "Blast furnace stove",
    baseLoad: 80, loadSwing: 7, loadDrift: 0.02, fuelPerLoad: 0.8, baseTemp: 900, tempPerLoad: 2.4,
    pressure: { base: 2.2, perLoad: 0.015 },
    nox: { base: 90, perTemp: 0.7, perLoad: 0.9, noise: 9 },
    sox: { base: 45, perFuel: 2.6, noise: 9 },
    pm: { base: 18, perLoad: 0.4, perHumidity: 0.09, perWind: 1.5, noise: 3 },
  },
  {
    industry: "Steel", facilityId: "ST-02", equipmentType: "Sinter plant",
    baseLoad: 72, loadSwing: 11, loadDrift: 0.06, fuelPerLoad: 0.35, baseTemp: 620, tempPerLoad: 1.8,
    pressure: null,
    nox: { base: 110, perTemp: 0.6, perLoad: 1.0, noise: 10 },
    sox: { base: 70, perFuel: 7.5, noise: 12 },
    pm: { base: 30, perLoad: 0.55, perHumidity: 0.12, perWind: 2.0, noise: 4.5 },
  },
  {
    industry: "Chemical", facilityId: "CH-01", equipmentType: "Process boiler",
    baseLoad: 64, loadSwing: 13, loadDrift: 0, fuelPerLoad: 0.12, baseTemp: 360, tempPerLoad: 1.4,
    pressure: { base: 28, perLoad: 0.2 },
    nox: { base: 60, perTemp: 0.8, perLoad: 0.5, noise: 5 },
    sox: { base: 25, perFuel: 9, noise: 5 },
    pm: { base: 7, perLoad: 0.12, perHumidity: 0.04, perWind: 0.6, noise: 1.2 },
  },
  {
    industry: "Chemical", facilityId: "CH-02", equipmentType: "Reformer furnace",
    baseLoad: 76, loadSwing: 6, loadDrift: 0.04, fuelPerLoad: 0.18, baseTemp: 780, tempPerLoad: 1.9,
    pressure: { base: 18, perLoad: 0.12 },
    nox: { base: 95, perTemp: 1.1, perLoad: 0.7, noise: 8 },
    sox: { base: 10, perFuel: 3.5, noise: 2.5 },
    pm: { base: 5, perLoad: 0.08, perHumidity: 0.03, perWind: 0.4, noise: 0.9 },
  },
  {
    industry: "Manufacturing", facilityId: "MF-01", equipmentType: "Industrial boiler",
    baseLoad: 58, loadSwing: 18, loadDrift: 0.03, fuelPerLoad: 0.07, baseTemp: 290, tempPerLoad: 1.3,
    pressure: { base: 10, perLoad: 0.07 },
    nox: { base: 45, perTemp: 0.7, perLoad: 0.45, noise: 4.5 },
    sox: { base: 18, perFuel: 11, noise: 3.5 },
    pm: { base: 9, perLoad: 0.16, perHumidity: 0.05, perWind: 0.7, noise: 1.4 },
  },
  {
    industry: "Manufacturing", facilityId: "MF-02", equipmentType: "Drying oven",
    baseLoad: 55, loadSwing: 20, loadDrift: -0.02, fuelPerLoad: 0.03, baseTemp: 160, tempPerLoad: 0.9,
    pressure: null,
    nox: { base: 20, perTemp: 0.5, perLoad: 0.3, noise: 2.5 },
    sox: { base: 4, perFuel: 6, noise: 1 },
    pm: { base: 12, perLoad: 0.22, perHumidity: 0.06, perWind: 0.9, noise: 1.8 },
  },
];

/** First reading of the simulated period. Fixed so the data never changes. */
const START_TIME_MS = Date.UTC(2026, 11, 1, 0, 0, 0);
const HOUR_MS = 60 * 60 * 1000;
export const DEMO_RECORDS_PER_FACILITY = 132; // 5.5 days of hourly readings

/** Small seeded random number generator (mulberry32): same seed, same numbers. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bell-curve noise with mean 0 and standard deviation 1 (Box-Muller method). */
function gaussian(random: () => number): number {
  const u = Math.max(random(), 1e-9);
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/** Simulates the hourly readings of one facility. */
function generateFacilityRecords(profile: FacilityProfile, seed: number): EmissionRecord[] {
  const random = createRandom(seed);
  const records: EmissionRecord[] = [];

  // "Slow noise" values. Each hour keeps 80% of the previous value, so
  // conditions change gradually like a real process instead of jumping about.
  let loadNoise = 0;
  let fuelNoise = 0;
  let tempNoise = 0;
  let windNoise = 0;
  let humidityNoise = 0;
  let ambientNoise = 0;
  let windDirection = random() * 360;

  for (let hour = 0; hour < DEMO_RECORDS_PER_FACILITY; hour++) {
    const dayAngle = (2 * Math.PI * hour) / 24;

    // --- Operational data ---
    loadNoise = 0.8 * loadNoise + gaussian(random) * 2.5;
    const operatingLoad = clamp(
      profile.baseLoad +
        profile.loadSwing * Math.sin(dayAngle - Math.PI / 2) + // higher in daytime
        profile.loadDrift * hour +
        loadNoise,
      20,
      100,
    );

    fuelNoise = 0.8 * fuelNoise + gaussian(random) * 0.02; // fuel quality variation
    const fuelConsumption = profile.fuelPerLoad * operatingLoad * (1 + fuelNoise);

    tempNoise = 0.8 * tempNoise + gaussian(random) * 6;
    const equipmentTemperature = profile.baseTemp + profile.tempPerLoad * operatingLoad + tempNoise;

    const operatingPressure = profile.pressure
      ? profile.pressure.base +
        profile.pressure.perLoad * operatingLoad +
        gaussian(random) * profile.pressure.base * 0.01
      : null;

    // --- Environmental data ---
    ambientNoise = 0.8 * ambientNoise + gaussian(random) * 0.6;
    const ambientTemperature = 24 + 6 * Math.sin(dayAngle - (2 * Math.PI * 9) / 24) + ambientNoise;

    humidityNoise = 0.8 * humidityNoise + gaussian(random) * 2.5;
    const humidity = clamp(
      62 - 14 * Math.sin(dayAngle - (2 * Math.PI * 9) / 24) + humidityNoise,
      15,
      98,
    );

    windNoise = 0.8 * windNoise + gaussian(random) * 0.5;
    const windSpeed = Math.max(0.2, 3.5 + 1.2 * Math.sin(dayAngle - Math.PI / 3) + windNoise);

    windDirection = (windDirection + gaussian(random) * 12 + 360) % 360;

    // --- Emission data ---
    // Simple invented relationships so the data has patterns a model can learn:
    //   NOx rises with equipment temperature and load,
    //   SOx rises with fuel consumption,
    //   PM rises with load and humidity and falls with wind speed.
    const tempAboveBase = equipmentTemperature - profile.baseTemp;
    const nox =
      profile.nox.base +
      profile.nox.perTemp * tempAboveBase +
      profile.nox.perLoad * operatingLoad +
      gaussian(random) * profile.nox.noise;
    const sox =
      profile.sox.base + profile.sox.perFuel * fuelConsumption + gaussian(random) * profile.sox.noise;
    const pm =
      profile.pm.base +
      profile.pm.perLoad * operatingLoad +
      profile.pm.perHumidity * humidity -
      profile.pm.perWind * windSpeed +
      gaussian(random) * profile.pm.noise;

    records.push({
      timestamp: new Date(START_TIME_MS + hour * HOUR_MS).toISOString(),
      industry: profile.industry,
      facilityId: profile.facilityId,
      equipmentType: profile.equipmentType,
      fuelConsumption: round(fuelConsumption),
      equipmentTemperature: round(equipmentTemperature, 1),
      operatingLoad: round(operatingLoad, 1),
      operatingPressure: operatingPressure === null ? null : round(operatingPressure),
      windSpeed: round(windSpeed, 1),
      windDirection: round(windDirection, 0),
      humidity: round(humidity, 1),
      ambientTemperature: round(ambientTemperature, 1),
      nox: round(Math.max(0, nox)),
      sox: round(Math.max(0, sox)),
      pm: round(Math.max(0, pm)),
    });
  }
  return records;
}

/** Builds the full simulated dataset: 12 facilities x 132 hourly readings. */
export function generateDemoDataset(): EmissionRecord[] {
  return FACILITY_PROFILES.flatMap((profile, index) =>
    generateFacilityRecords(profile, 1000 + index * 97),
  );
}
