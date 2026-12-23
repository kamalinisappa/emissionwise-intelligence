// SHARED APPLICATION STATE
// ------------------------
// One place that holds the dataset and the user's selections (industry,
// facility, pollutant). Every page reads from here, so changing a selection
// on one page updates all the others.
//
// The selections and any uploaded dataset are saved in the browser's local
// storage so they survive a page refresh. Nothing is sent to a server.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { INDUSTRIES, POLLUTANTS } from "@/lib/emission/constants";
import { buildForecast } from "@/lib/emission/prediction";
import type { ForecastResult } from "@/lib/emission/prediction";
import { getFacilityRecords } from "@/lib/emission/processing";
import { generateRecommendations } from "@/lib/emission/recommendations";
import type { Recommendation } from "@/lib/emission/recommendations";
import { generateDemoDataset } from "@/lib/emission/syntheticData";
import type { DataSourceInfo, EmissionRecord, Pollutant } from "@/lib/emission/types";

const STORAGE_KEY = "emissionwise:state:v1";

const DEMO_SOURCE: DataSourceInfo = { kind: "demo", label: "Simulated demonstration dataset" };

interface StoredState {
  industry: string;
  facilityId: string;
  pollutant: Pollutant;
  source: DataSourceInfo;
  /** Only saved for uploaded data. Demo data is simply generated again. */
  uploadedRecords: EmissionRecord[] | null;
}

export interface FacilityOption {
  facilityId: string;
  equipmentType: string;
}

interface AppData {
  records: EmissionRecord[];
  source: DataSourceInfo;
  industry: string;
  facilityId: string;
  pollutant: Pollutant;
  /** Facilities in the dataset for the selected industry. */
  facilities: FacilityOption[];
  /** Readings of the selected facility, oldest first. */
  facilityRecords: EmissionRecord[];
  /** One trained model and forecast per pollutant for the selected facility. */
  forecasts: Record<Pollutant, ForecastResult>;
  /** Rule-based suggestions per pollutant for the selected facility. */
  recommendations: Record<Pollutant, Recommendation[]>;
  setIndustry: (industry: string) => void;
  setFacilityId: (facilityId: string) => void;
  setPollutant: (pollutant: Pollutant) => void;
  loadDemoData: () => void;
  replaceRecords: (records: EmissionRecord[], label: string) => void;
}

const AppDataContext = createContext<AppData | null>(null);

/** Lists the facilities of one industry found in the dataset. */
export function listFacilities(records: EmissionRecord[], industry: string): FacilityOption[] {
  const seen = new Map<string, FacilityOption>();
  for (const record of records) {
    if (record.industry === industry && !seen.has(record.facilityId)) {
      seen.set(record.facilityId, {
        facilityId: record.facilityId,
        equipmentType: record.equipmentType,
      });
    }
  }
  return [...seen.values()].sort((a, b) => a.facilityId.localeCompare(b.facilityId));
}

/** Picks a sensible industry and facility for a dataset. */
function firstSelection(records: EmissionRecord[]): { industry: string; facilityId: string } {
  const industry =
    INDUSTRIES.find((name) => records.some((r) => r.industry === name)) ?? INDUSTRIES[0];
  return { industry, facilityId: listFacilities(records, industry)[0]?.facilityId ?? "" };
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<EmissionRecord[]>(() => generateDemoDataset());
  const [source, setSource] = useState<DataSourceInfo>(DEMO_SOURCE);
  const [industry, setIndustryState] = useState<string>(INDUSTRIES[0]);
  const [facilityId, setFacilityId] = useState<string>("OG-01");
  const [pollutant, setPollutant] = useState<Pollutant>("nox");
  const [restored, setRestored] = useState(false);

  // Restore saved state once, after the page has loaded in the browser.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<StoredState>;
        if (saved.source?.kind === "uploaded" && Array.isArray(saved.uploadedRecords)) {
          setRecords(saved.uploadedRecords);
          setSource(saved.source);
        }
        if (typeof saved.industry === "string") setIndustryState(saved.industry);
        if (typeof saved.facilityId === "string") setFacilityId(saved.facilityId);
        if (saved.pollutant && POLLUTANTS.includes(saved.pollutant)) setPollutant(saved.pollutant);
      }
    } catch {
      // Unreadable saved state is ignored; the demo data stays in place.
    }
    setRestored(true);
  }, []);

  // Save whenever something changes (only after the restore step has run).
  useEffect(() => {
    if (!restored) return;
    const state: StoredState = {
      industry,
      facilityId,
      pollutant,
      source,
      uploadedRecords: source.kind === "uploaded" ? records : null,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or unavailable: the app still works for this session.
    }
  }, [restored, industry, facilityId, pollutant, source, records]);

  const facilities = useMemo(() => listFacilities(records, industry), [records, industry]);

  // If the selected facility does not exist for this industry, use the first one.
  useEffect(() => {
    if (!restored) return;
    if (!facilities.some((f) => f.facilityId === facilityId)) {
      setFacilityId(facilities[0]?.facilityId ?? "");
    }
  }, [restored, facilities, facilityId]);

  const setIndustry = useCallback(
    (next: string) => {
      setIndustryState(next);
      setFacilityId(listFacilities(records, next)[0]?.facilityId ?? "");
    },
    [records],
  );

  const loadDemoData = useCallback(() => {
    const demo = generateDemoDataset();
    const selection = firstSelection(demo);
    setRecords(demo);
    setSource(DEMO_SOURCE);
    setIndustryState(selection.industry);
    setFacilityId(selection.facilityId);
  }, []);

  const replaceRecords = useCallback((next: EmissionRecord[], label: string) => {
    const selection = firstSelection(next);
    setRecords(next);
    setSource({ kind: "uploaded", label });
    setIndustryState(selection.industry);
    setFacilityId(selection.facilityId);
  }, []);

  const facilityRecords = useMemo(
    () => getFacilityRecords(records, facilityId),
    [records, facilityId],
  );

  // Train the three separate models (NOx, SOx, PM) for the selected facility.
  const forecasts = useMemo<Record<Pollutant, ForecastResult>>(
    () => ({
      nox: buildForecast(facilityRecords, "nox"),
      sox: buildForecast(facilityRecords, "sox"),
      pm: buildForecast(facilityRecords, "pm"),
    }),
    [facilityRecords],
  );

  const recommendations = useMemo<Record<Pollutant, Recommendation[]>>(() => {
    const forPollutant = (p: Pollutant) => {
      const result = forecasts[p];
      return result.ok ? generateRecommendations(p, result.forecast, facilityRecords) : [];
    };
    return { nox: forPollutant("nox"), sox: forPollutant("sox"), pm: forPollutant("pm") };
  }, [forecasts, facilityRecords]);

  const value: AppData = {
    records,
    source,
    industry,
    facilityId,
    pollutant,
    facilities,
    facilityRecords,
    forecasts,
    recommendations,
    setIndustry,
    setFacilityId,
    setPollutant,
    loadDemoData,
    replaceRecords,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

/** Hook used by pages and components to read the shared state. */
export function useAppData(): AppData {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider");
  return context;
}
