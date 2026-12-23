import { useState } from "react";

import { BeforeAfterChart } from "@/components/charts/BeforeAfterChart";
import { Note, Panel, StatCard } from "@/components/common/Panel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EMISSION_UNIT, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatNumber, formatTimestamp } from "@/lib/emission/format";
import { calculateReduction, parseReading } from "@/lib/emission/impact";
import type { ReductionResult } from "@/lib/emission/impact";
import type { EmissionRecord, Pollutant } from "@/lib/emission/types";

const USER_ENTERED = "Entered by user";

/** One reading: its text, and where it came from. */
interface ReadingState {
  text: string;
  pickedTimestamp: string;
  origin: string;
}

/** Plain-language description of the result. */
export function describeResult(result: ReductionResult, label: string): string {
  if (!result.ok) return result.error;
  const amount = `${formatNumber(Math.abs(result.absoluteReduction), 2)} ${EMISSION_UNIT}`;
  const percent = `${formatNumber(Math.abs(result.percentageReduction))}%`;
  if (result.outcome === "reduction") {
    return `The after reading is ${amount} lower than the before reading. That is a ${percent} reduction in ${label}.`;
  }
  if (result.outcome === "increase") {
    return `The after reading is ${amount} higher than the before reading. ${label} increased by ${percent}, so no reduction is shown.`;
  }
  return `The before and after readings are the same, so there is no change in ${label}.`;
}

/**
 * Before/after comparison for one facility and pollutant.
 * Readings can be typed in or picked from the facility's dataset.
 */
export function ReductionCalculator({
  facilityRecords,
  pollutant,
  datasetIsSimulated,
}: {
  facilityRecords: EmissionRecord[];
  pollutant: Pollutant;
  datasetIsSimulated: boolean;
}) {
  const label = POLLUTANT_INFO[pollutant].label;
  const datasetOrigin = datasetIsSimulated ? "Simulated demonstration reading" : "Reading from uploaded file";

  const fromRecord = (record: EmissionRecord | undefined): ReadingState =>
    record
      ? {
          text: String(record[pollutant]),
          pickedTimestamp: record.timestamp,
          origin: `${datasetOrigin}, ${formatTimestamp(record.timestamp)}`,
        }
      : { text: "", pickedTimestamp: "", origin: USER_ENTERED };

  // Start with the facility's earliest and latest readings as an example.
  const [before, setBefore] = useState<ReadingState>(() => fromRecord(facilityRecords[0]));
  const [after, setAfter] = useState<ReadingState>(() =>
    fromRecord(facilityRecords[facilityRecords.length - 1]),
  );

  const result = calculateReduction(parseReading(before.text), parseReading(after.text));

  const field = (
    id: string,
    title: string,
    state: ReadingState,
    setState: (next: ReadingState) => void,
  ) => (
    <div className="space-y-3 rounded-md border p-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-value`}>
          {title} {label} reading ({EMISSION_UNIT})
        </Label>
        <Input
          id={`${id}-value`}
          inputMode="decimal"
          value={state.text}
          onChange={(event) =>
            setState({ text: event.target.value, pickedTimestamp: "", origin: USER_ENTERED })
          }
        />
      </div>
      {facilityRecords.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-pick`}>Or select a reading from the dataset</Label>
          <Select
            value={state.pickedTimestamp}
            onValueChange={(timestamp) =>
              setState(fromRecord(facilityRecords.find((r) => r.timestamp === timestamp)))
            }
          >
            <SelectTrigger id={`${id}-pick`} className="w-full">
              <SelectValue placeholder="Select a reading" />
            </SelectTrigger>
            <SelectContent>
              {facilityRecords.map((record) => (
                <SelectItem key={record.timestamp} value={record.timestamp}>
                  {formatTimestamp(record.timestamp)} · {formatNumber(record[pollutant], 2)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <p className="text-xs text-muted-foreground" data-testid={`${id}-origin`}>
        Source: {state.origin}
      </p>
    </div>
  );

  return (
    <>
      <Panel
        title="Before and after readings"
        description="Type your own readings or select readings from the loaded dataset."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {field("before", "Before-action", before, setBefore)}
          {field("after", "After-action", after, setAfter)}
        </div>
      </Panel>

      {result.ok ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Absolute reduction"
                value={formatNumber(result.absoluteReduction, 2)}
                unit={EMISSION_UNIT}
                hint="Before - After"
              />
              <StatCard
                label="Percentage reduction"
                value={`${formatNumber(result.percentageReduction)}%`}
                hint="((Before - After) / Before) × 100"
              />
            </div>
            <Panel title="What this result means">
              <p className="text-sm leading-relaxed text-foreground" data-testid="reduction-explanation">
                {describeResult(result, label)}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                This compares two readings only. On its own it does not show that a particular
                action caused the change, because load, fuel and weather also affect readings.
                Supporting a cause needs repeated measurements under comparable conditions.
              </p>
            </Panel>
          </div>
          <Panel title={`${label}: before versus after`}>
            <BeforeAfterChart before={result.before} after={result.after} />
          </Panel>
        </div>
      ) : (
        <div role="alert" data-testid="reduction-error">
          <Note tone="caution">{result.error}</Note>
        </div>
      )}
    </>
  );
}
