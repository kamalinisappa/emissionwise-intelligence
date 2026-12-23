import { POLLUTANTS, POLLUTANT_INFO } from "@/lib/emission/constants";
import { cn } from "@/lib/utils";
import { useAppData } from "@/state/AppDataContext";

/** Three buttons to switch between NOx, SOx and PM. */
export function PollutantSwitch() {
  const { pollutant, setPollutant } = useAppData();
  return (
    <div role="group" aria-label="Pollutant" className="inline-flex rounded-md border bg-muted p-1">
      {POLLUTANTS.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={pollutant === p}
          onClick={() => setPollutant(p)}
          className={cn(
            "rounded px-4 py-1.5 text-sm font-medium transition-colors",
            pollutant === p
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {POLLUTANT_INFO[p].label}
        </button>
      ))}
    </div>
  );
}
