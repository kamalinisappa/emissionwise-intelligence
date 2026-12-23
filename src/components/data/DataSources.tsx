import { Panel } from "@/components/common/Panel";

const SOURCES = [
  {
    name: "CEMS",
    meaning: "Continuous Emissions Monitoring Systems",
    provides: "Stack measurements such as NOx, SOx and PM.",
  },
  {
    name: "SCADA / PLC",
    meaning: "Industrial operational systems",
    provides: "Fuel consumption, equipment temperature, operating load and pressure.",
  },
  {
    name: "Environmental sensors",
    meaning: "On-site weather and air sensors",
    provides: "Wind speed, wind direction, humidity and ambient temperature.",
  },
  {
    name: "Authorised weather data sources",
    meaning: "Approved external weather services",
    provides: "Weather conditions where on-site sensors are not available.",
  },
];

/** Explains where this kind of data would come from in a real facility. */
export function DataSources() {
  return (
    <Panel
      title="Possible real-world data sources"
      description="In a real deployment, with authorisation, the same fields could come from the systems below. None of them are connected to this prototype."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {SOURCES.map((source) => (
          <div key={source.name} className="rounded-md border p-4">
            <p className="font-semibold text-foreground">{source.name}</p>
            <p className="text-sm text-muted-foreground">{source.meaning}</p>
            <p className="mt-2 text-sm text-foreground">{source.provides}</p>
            <p className="mt-2 text-xs font-medium text-muted-foreground">Status: not connected</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}
