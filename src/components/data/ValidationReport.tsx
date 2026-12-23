import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CsvParseResult } from "@/lib/emission/csv";

const ISSUES_SHOWN = 50;

export interface UploadReport {
  fileName: string;
  result: CsvParseResult;
}

/** Shows what happened to an uploaded file, including every missing or invalid value. */
export function ValidationReport({ report }: { report: UploadReport }) {
  const { result, fileName } = report;

  if (result.fileError) {
    return (
      <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        <p className="font-medium">{fileName} could not be used.</p>
        <p>{result.fileError} The dataset was not changed.</p>
      </div>
    );
  }

  const accepted = result.validRecords.length;
  return (
    <div className="space-y-3" data-testid="validation-report">
      <div className="rounded-md border bg-muted px-4 py-3 text-sm text-foreground">
        <p className="font-medium">Validation result for {fileName}</p>
        <p>
          {result.totalRows} rows read · {accepted} valid · {result.invalidRowCount} rejected.{" "}
          {accepted > 0
            ? "Valid rows replaced the dataset. Rejected rows were left out."
            : "No valid rows were found, so the dataset was not changed."}
        </p>
      </div>
      {result.issues.length > 0 && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File line</TableHead>
                <TableHead>Column</TableHead>
                <TableHead>Value found</TableHead>
                <TableHead>Problem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.issues.slice(0, ISSUES_SHOWN).map((issue, index) => (
                <TableRow key={`${issue.row}-${issue.column}-${index}`}>
                  <TableCell>{issue.row}</TableCell>
                  <TableCell>{issue.column}</TableCell>
                  <TableCell>{issue.value === "" ? "(empty)" : issue.value}</TableCell>
                  <TableCell>{issue.problem}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {result.issues.length > ISSUES_SHOWN && (
            <p className="border-t px-4 py-2 text-xs text-muted-foreground">
              Showing the first {ISSUES_SHOWN} of {result.issues.length} problems.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
