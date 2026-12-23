import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber, formatTimestamp } from "@/lib/emission/format";
import type { EmissionRecord } from "@/lib/emission/types";

const ROWS_PER_PAGE = 20;

/** Table columns: heading and how to show the value of one record. */
const COLUMNS: { header: string; cell: (r: EmissionRecord) => string }[] = [
  { header: "Timestamp", cell: (r) => formatTimestamp(r.timestamp) },
  { header: "Industry type", cell: (r) => r.industry },
  { header: "Facility ID", cell: (r) => r.facilityId },
  { header: "Equipment type", cell: (r) => r.equipmentType },
  { header: "Fuel (t/h)", cell: (r) => formatNumber(r.fuelConsumption, 2) },
  { header: "Equip. temp (°C)", cell: (r) => formatNumber(r.equipmentTemperature) },
  { header: "Load (%)", cell: (r) => formatNumber(r.operatingLoad) },
  { header: "Pressure (bar)", cell: (r) => (r.operatingPressure === null ? "n/a" : formatNumber(r.operatingPressure, 2)) },
  { header: "Wind (m/s)", cell: (r) => formatNumber(r.windSpeed) },
  { header: "Wind dir (°)", cell: (r) => formatNumber(r.windDirection, 0) },
  { header: "Humidity (%)", cell: (r) => formatNumber(r.humidity) },
  { header: "Ambient (°C)", cell: (r) => formatNumber(r.ambientTemperature) },
  { header: "NOx", cell: (r) => formatNumber(r.nox, 2) },
  { header: "SOx", cell: (r) => formatNumber(r.sox, 2) },
  { header: "PM", cell: (r) => formatNumber(r.pm, 2) },
];

/** The dataset as a scrollable table, 20 rows per page. */
export function DataTable({ records }: { records: EmissionRecord[] }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(records.length / ROWS_PER_PAGE));

  // Go back to the first page whenever the filtered rows change.
  useEffect(() => setPage(0), [records]);

  const currentPage = Math.min(page, pageCount - 1);
  const rows = records.slice(currentPage * ROWS_PER_PAGE, (currentPage + 1) * ROWS_PER_PAGE);

  if (records.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No rows match these filters.</p>;
  }

  return (
    <div>
      <Table data-testid="data-table">
        <TableHeader>
          <TableRow>
            {COLUMNS.map((column) => (
              <TableHead key={column.header} className="whitespace-nowrap">
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((record) => (
            <TableRow key={`${record.facilityId}-${record.timestamp}`}>
              {COLUMNS.map((column) => (
                <TableCell key={column.header} className="whitespace-nowrap">
                  {column.cell(record)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          Page {currentPage + 1} of {pageCount} · {records.length} rows · emissions in mg/Nm³
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
