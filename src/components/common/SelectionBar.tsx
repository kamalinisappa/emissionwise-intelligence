import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INDUSTRIES } from "@/lib/emission/constants";
import { useAppData } from "@/state/AppDataContext";

import { PollutantSwitch } from "./PollutantSwitch";

/**
 * Industry and facility selectors (and optionally the pollutant switch).
 * They change the shared state, so every page follows the same selection.
 */
export function SelectionBar({ showPollutant = false }: { showPollutant?: boolean }) {
  const { industry, facilityId, facilities, setIndustry, setFacilityId } = useAppData();

  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="w-full space-y-1.5 sm:w-56">
        <Label htmlFor="industry-select">Industry</Label>
        <Select value={industry} onValueChange={setIndustry}>
          <SelectTrigger id="industry-select" className="w-full">
            <SelectValue placeholder="Select industry" />
          </SelectTrigger>
          <SelectContent>
            {INDUSTRIES.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-full space-y-1.5 sm:w-64">
        <Label htmlFor="facility-select">Facility</Label>
        {facilities.length > 0 ? (
          <Select value={facilityId} onValueChange={setFacilityId}>
            <SelectTrigger id="facility-select" className="w-full">
              <SelectValue placeholder="Select facility" />
            </SelectTrigger>
            <SelectContent>
              {facilities.map((facility) => (
                <SelectItem key={facility.facilityId} value={facility.facilityId}>
                  {facility.facilityId} · {facility.equipmentType}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
            No facilities for this industry in the loaded data.
          </p>
        )}
      </div>

      {showPollutant && (
        <div className="space-y-1.5">
          <Label>Pollutant</Label>
          <PollutantSwitch />
        </div>
      )}
    </div>
  );
}
