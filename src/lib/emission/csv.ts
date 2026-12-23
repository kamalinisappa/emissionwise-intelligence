// CSV IMPORT AND EXPORT
// ---------------------
// Converts the dataset to CSV text and back, and validates uploaded files.
// Rows with missing or invalid values are reported and left out, so they can
// never reach the models.
import { INDUSTRIES } from "./constants";
import type { EmissionRecord } from "./types";

type ColumnKind = "timestamp" | "industry" | "text" | "number" | "optionalNumber";

interface CsvColumn {
  header: string;
  field: keyof EmissionRecord;
  kind: ColumnKind;
  min?: number;
  max?: number;
}

/** The CSV columns, in file order. */
export const CSV_COLUMNS: CsvColumn[] = [
  { header: "timestamp", field: "timestamp", kind: "timestamp" },
  { header: "industry_type", field: "industry", kind: "industry" },
  { header: "facility_id", field: "facilityId", kind: "text" },
  { header: "equipment_type", field: "equipmentType", kind: "text" },
  { header: "fuel_consumption", field: "fuelConsumption", kind: "number", min: 0 },
  { header: "equipment_temperature", field: "equipmentTemperature", kind: "number" },
  { header: "operating_load", field: "operatingLoad", kind: "number", min: 0, max: 100 },
  { header: "operating_pressure", field: "operatingPressure", kind: "optionalNumber", min: 0 },
  { header: "wind_speed", field: "windSpeed", kind: "number", min: 0 },
  { header: "wind_direction", field: "windDirection", kind: "number", min: 0, max: 360 },
  { header: "humidity", field: "humidity", kind: "number", min: 0, max: 100 },
  { header: "ambient_temperature", field: "ambientTemperature", kind: "number" },
  { header: "nox", field: "nox", kind: "number", min: 0 },
  { header: "sox", field: "sox", kind: "number", min: 0 },
  { header: "pm", field: "pm", kind: "number", min: 0 },
];

export interface CsvIssue {
  /** Line number in the file (the header is line 1). */
  row: number;
  column: string;
  value: string;
  problem: string;
}

export interface CsvParseResult {
  totalRows: number;
  validRecords: EmissionRecord[];
  invalidRowCount: number;
  issues: CsvIssue[];
  /** Set when the file cannot be read at all (e.g. missing columns). */
  fileError: string | null;
}

function escapeCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Dataset -> CSV text. */
export function recordsToCsv(records: EmissionRecord[]): string {
  const lines = [CSV_COLUMNS.map((c) => c.header).join(",")];
  for (const record of records) {
    const cells = CSV_COLUMNS.map((column) => {
      const value = record[column.field];
      return value === null ? "" : escapeCell(String(value));
    });
    lines.push(cells.join(","));
  }
  return lines.join("\n");
}

/** Splits CSV text into rows of cells, supporting "quoted, values". */
function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // Ignore completely empty lines.
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** CSV text -> validated records plus a list of every problem found. */
export function parseCsv(text: string): CsvParseResult {
  const empty: CsvParseResult = {
    totalRows: 0,
    validRecords: [],
    invalidRowCount: 0,
    issues: [],
    fileError: null,
  };
  const rows = splitCsv(text.replace(/^\uFEFF/, ""));
  const headerRow = rows[0];
  if (!headerRow) return { ...empty, fileError: "The file is empty." };

  // Match columns by header name (order in the file does not matter).
  const headers = headerRow.map((h) => h.trim().toLowerCase());
  const missing = CSV_COLUMNS.filter((c) => !headers.includes(c.header)).map((c) => c.header);
  if (missing.length > 0) {
    return { ...empty, fileError: `Missing required column(s): ${missing.join(", ")}.` };
  }
  const dataRows = rows.slice(1);
  if (dataRows.length === 0) return { ...empty, fileError: "The file has headings but no data rows." };

  const validRecords: EmissionRecord[] = [];
  const issues: CsvIssue[] = [];
  let invalidRowCount = 0;

  dataRows.forEach((cells, index) => {
    const rowNumber = index + 2;
    const rowIssues: CsvIssue[] = [];
    const text: Partial<Record<keyof EmissionRecord, string>> = {};
    const numbers: Partial<Record<keyof EmissionRecord, number | null>> = {};

    for (const column of CSV_COLUMNS) {
      const raw = (cells[headers.indexOf(column.header)] ?? "").trim();
      const report = (problem: string) =>
        rowIssues.push({ row: rowNumber, column: column.header, value: raw, problem });

      if (raw === "") {
        if (column.kind === "optionalNumber") numbers[column.field] = null;
        else report("Missing value");
        continue;
      }

      if (column.kind === "timestamp") {
        const time = Date.parse(raw);
        if (Number.isNaN(time)) report("Not a valid date and time");
        else text[column.field] = new Date(time).toISOString();
      } else if (column.kind === "industry") {
        const match = INDUSTRIES.find((name) => name.toLowerCase() === raw.toLowerCase());
        if (!match) report(`Unknown industry (use one of: ${INDUSTRIES.join(", ")})`);
        else text[column.field] = match;
      } else if (column.kind === "text") {
        text[column.field] = raw;
      } else {
        const value = Number(raw);
        if (!Number.isFinite(value)) report("Not a number");
        else if (column.min !== undefined && value < column.min) report(`Below ${column.min}`);
        else if (column.max !== undefined && value > column.max) report(`Above ${column.max}`);
        else numbers[column.field] = value;
      }
    }

    if (rowIssues.length > 0) {
      invalidRowCount++;
      issues.push(...rowIssues);
      return;
    }

    validRecords.push({
      timestamp: text.timestamp ?? "",
      industry: text.industry ?? "",
      facilityId: text.facilityId ?? "",
      equipmentType: text.equipmentType ?? "",
      fuelConsumption: numbers.fuelConsumption ?? 0,
      equipmentTemperature: numbers.equipmentTemperature ?? 0,
      operatingLoad: numbers.operatingLoad ?? 0,
      operatingPressure: numbers.operatingPressure ?? null,
      windSpeed: numbers.windSpeed ?? 0,
      windDirection: numbers.windDirection ?? 0,
      humidity: numbers.humidity ?? 0,
      ambientTemperature: numbers.ambientTemperature ?? 0,
      nox: numbers.nox ?? 0,
      sox: numbers.sox ?? 0,
      pm: numbers.pm ?? 0,
    });
  });

  return { totalRows: dataRows.length, validRecords, invalidRowCount, issues, fileError: null };
}
