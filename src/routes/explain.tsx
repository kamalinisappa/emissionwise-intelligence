import { createFileRoute } from "@tanstack/react-router";

import { ContributionChart } from "@/components/charts/ContributionChart";
import { FeatureImportanceChart } from "@/components/charts/FeatureImportanceChart";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, Note, Panel } from "@/components/common/Panel";
import { SelectionBar } from "@/components/common/SelectionBar";
import { EMISSION_UNIT, POLLUTANT_INFO, featureUnit } from "@/lib/emission/constants";
import { formatNumber, formatSignedPercent } from "@/lib/emission/format";
import type { PollutantForecast } from "@/lib/emission/prediction";
import { useAppData } from "@/state/AppDataContext";

export const Route = createFileRoute("/explain")({
  head: () => ({
    meta: [
      { title: "Explainable Analysis | EmissionWise" },
      { name: "description", content: "See which input variables the regression model weights most for each pollutant prediction." },
      { property: "og:title", content: "Explainable Analysis | EmissionWise" },
      { property: "og:description", content: "See which input variables the regression model weights most for each pollutant prediction." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExplainPage,
});

const DIRECTION_TEXT = {
  increase: "rise",
  decrease: "fall",
  stable: "stay about the same",
} as const;

function ExplainPage() {
  const { pollutant, forecasts, facilityId, source } = useAppData();
  const result = forecasts[pollutant];

  return (
    <>
      <PageHeader
        title="Explainable Analysis"
        description="Opens up the prediction model so you can see which inputs it relies on."
      >
        <SelectionBar showPollutant />
      </PageHeader>

      {result.ok ? (
        <Explanation
          forecast={result.forecast}
          facilityId={facilityId}
          datasetName={source.kind === "demo" ? "this demonstration dataset" : "the uploaded dataset"}
        />
      ) : (
        <EmptyState message={`No model is available to explain. ${result.reason}`} />
      )}
    </>
  );
}

function Explanation({
  forecast,
  facilityId,
  datasetName,
}: {
  forecast: PollutantForecast;
  facilityId: string;
  datasetName: string;
}) {
  const label = POLLUTANT_INFO[forecast.pollutant].label;
  const top = forecast.importance.slice(0, 3);
  const drivers = forecast.contributions.filter((c) => Math.abs(c.contribution) > 0.005).slice(0, 3);

  return (
    <>
      <section>
        <h2 className="text-xl font-semibold text-foreground">Why Is Pollution Predicted to Increase?</h2>
        <p className="mt-1 text-sm text-muted-foreground" data-testid="explain-summary">
          For facility {facilityId}, the model currently predicts {label} to{" "}
          {DIRECTION_TEXT[forecast.direction]} ({formatSignedPercent(forecast.changePct)}) in the
          next interval. The charts below show which inputs are associated with that prediction.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title={`Feature importance for ${label}`}
          description="Share of the model's total weight given to each input (from standardised regression coefficients)."
        >
          <FeatureImportanceChart importance={forecast.importance} />
        </Panel>
        <Panel
          title="Effect of the latest reading"
          description={`How much each input moves this prediction above or below the model's average, in ${EMISSION_UNIT}.`}
        >
          <ContributionChart contributions={forecast.contributions} />
        </Panel>
      </div>

      <Panel title="In simple words">
        <ul className="space-y-2 text-sm leading-relaxed text-foreground" data-testid="explain-sentences">
          {top.map((feature, index) => (
            <li key={feature.key}>
              {index === 0
                ? `The model gives relatively high importance to ${feature.label.toLowerCase()} in ${datasetName}`
                : `${feature.label} is also weighted by the model`}{" "}
              ({formatNumber(feature.importancePct, 0)}% of total weight).{" "}
              {feature.direction === "raises" &&
                `Higher ${feature.label.toLowerCase()} is associated with a higher predicted ${label}.`}
              {feature.direction === "lowers" &&
                `Higher ${feature.label.toLowerCase()} is associated with a lower predicted ${label}.`}
            </li>
          ))}
          {drivers.map((driver) => (
            <li key={`driver-${driver.key}`}>
              In the latest reading, {driver.label.toLowerCase()} is {formatNumber(driver.value)}{" "}
              {featureUnit(driver.key)} (training average {formatNumber(driver.average)}), which
              moves the prediction {driver.contribution > 0 ? "up" : "down"} by{" "}
              {formatNumber(Math.abs(driver.contribution), 2)} {EMISSION_UNIT}.
            </li>
          ))}
        </ul>
      </Panel>

      <Note tone="caution">
        <p className="font-medium">Model associations are not proven physical causes.</p>
        <p className="mt-1">
          These numbers describe patterns the regression model found in the data. They do not prove
          that changing an input will change emissions. Inputs such as load, fuel and temperature
          also rise and fall together, so the model may split weight between them in ways that do
          not match the real process. An engineer must confirm any cause on site.
        </p>
      </Note>
    </>
  );
}
