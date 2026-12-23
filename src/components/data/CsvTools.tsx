import { Download, RotateCcw, Upload } from "lucide-react";
import { useRef } from "react";
import type { ChangeEvent } from "react";

import { downloadTextFile } from "@/components/common/downloadFile";
import { Button } from "@/components/ui/button";
import { parseCsv, recordsToCsv } from "@/lib/emission/csv";
import type { EmissionRecord } from "@/lib/emission/types";
import { useAppData } from "@/state/AppDataContext";

import type { UploadReport } from "./ValidationReport";

/** Largest file accepted, so the browser's local storage is not overfilled. */
const MAX_FILE_BYTES = 2 * 1024 * 1024;

/** Buttons for CSV upload, CSV download and loading the demonstration data. */
export function CsvTools({
  rowsToDownload,
  onReport,
}: {
  rowsToDownload: EmissionRecord[];
  onReport: (report: UploadReport | null) => void;
}) {
  const { loadDemoData, replaceRecords } = useAppData();
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allows choosing the same file again
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      onReport({
        fileName: file.name,
        result: { totalRows: 0, validRecords: [], invalidRowCount: 0, issues: [], fileError: "The file is larger than 2 MB." },
      });
      return;
    }

    // Validate every row. Only valid rows are loaded into the app.
    const result = parseCsv(await file.text());
    onReport({ fileName: file.name, result });
    if (!result.fileError && result.validRecords.length > 0) {
      replaceRecords(result.validRecords, `Uploaded file: ${file.name}`);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        aria-label="CSV file"
        onChange={handleFile}
      />
      <Button variant="outline" onClick={() => fileInput.current?.click()}>
        <Upload aria-hidden /> Upload CSV
      </Button>
      <Button
        variant="outline"
        disabled={rowsToDownload.length === 0}
        onClick={() => downloadTextFile("emissionwise-data.csv", recordsToCsv(rowsToDownload))}
      >
        <Download aria-hidden /> Download CSV
      </Button>
      <Button
        onClick={() => {
          loadDemoData();
          onReport(null);
        }}
      >
        <RotateCcw aria-hidden /> Load demonstration data
      </Button>
    </div>
  );
}
