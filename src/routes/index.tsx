import { createFileRoute } from "@tanstack/react-router";

import { EmissionTrendChart } from "@/components/charts/EmissionTrendChart";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, Note, Panel, StatCard } from "@/components/common/Panel";
import { RecommendationCard } from "@/components/common/RecommendationCard";
import { SelectionBar } from "@/components/common/SelectionBar";
import { EMISSION_UNIT, POLLUTANTS, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatNumber, formatSignedPercent, formatTimestamp } from "@/lib/emission/format";
import { useAppData } from "@/state/AppDataContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview Dashboard | EmissionWise" },
      { name: "description", content: "Latest simulated NOx, SOx and PM readings, trends and predictions for the selected facility." },
      { property: "og:title", content: "Overview Dashboard | EmissionWise" },
      { property: "og:description", content: "Latest simulated NOx, SOx and PM readings, trends and predictions for the selected facility." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { industry, facilityId, facilityRecords, forecasts, recommendations, source, records } =
    useAppData();
  const latest = facilityRecords[facilityRecords.length - 1];
  const recent = POLLUTANTS.flatMap((p) => recommendations[p]).filter((r) => !r.routine).slice(0, 3);

  return (
    <>
      <PageHeader
        title="Overview Dashboard"
        description="Latest readings, trend and next-interval predictions for the selected facility."
      >
        <SelectionBar />
      </PageHeader>

      {!latest ? (
        <EmptyState message="No readings are available for this selection." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Industry" value={industry} />
            <StatCard label="Facility" value={facilityId} hint={latest.equipmentType} />
            {POLLUTANTS.map((p) => (
              <StatCard
                key={p}
                label={`Latest ${POLLUTANT_INFO[p].label}`}
                value={formatNumber(latest[p])}
                unit={EMISSION_UNIT}
                hint={formatTimestamp(latest.timestamp)}
              />
            ))}
          </div>

          <Panel title="Emission trend" description="Simulated readings for the selected facility.">
            <EmissionTrendChart records={facilityRecords} />
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="Predicted pollution overview"
              description="Linear regression prediction for the next demonstration time interval."
            >
              <ul className="divide-y text-sm">
                {POLLUTANTS.map((p) => {
                  const result = forecasts[p];
                  return (
                    <li key={p} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <span className="font-medium text-foreground">{POLLUTANT_INFO[p].label}</span>
                      {result.ok ? (
                        <span className="text-muted-foreground">
                          {formatNumber(result.forecast.nextValue)} {EMISSION_UNIT} (
                          {formatSignedPercent(result.forecast.changePct)}, {result.forecast.direction})
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{result.reason}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Increase, decrease and stable are prototype indicators, not official compliance
                classifications.
              </p>
            </Panel>

            <Panel title="Data source status">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Source</dt>
                  <dd className="text-right font-medium text-foreground">{source.label}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Records loaded</dt>
                  <dd className="font-medium text-foreground">{records.length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Live sensor connection</dt>
                  <dd className="font-medium text-foreground">None</dd>
                </div>
              </dl>
            </Panel>
          </div>

          <Panel title="Recent recommendations">
            {recent.length > 0 ? (
              <div className="space-y-4">
                {recent.map((r) => (
                  <RecommendationCard key={r.id} recommendation={r} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No prototype rule is triggered for this facility. Continue routine monitoring.
              </p>
            )}
            <div className="mt-4">
              <Note tone="caution">
                Suggestions are for qualified engineers to review. The software never controls
                industrial equipment.
              </Note>
            </div>
          </Panel>
        </>
      )}
    </>
  );
}
