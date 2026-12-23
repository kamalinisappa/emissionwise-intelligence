import { createFileRoute } from "@tanstack/react-router";

import { HistoricalVsPredictedChart } from "@/components/charts/HistoricalVsPredictedChart";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, Note, Panel, StatCard } from "@/components/common/Panel";
import { SelectionBar } from "@/components/common/SelectionBar";
import { WhatIfPredictor } from "@/components/prediction/WhatIfPredictor";
import { EMISSION_UNIT, POLLUTANT_INFO } from "@/lib/emission/constants";
import { formatInterval, formatNumber, formatSignedPercent, formatTimestamp } from "@/lib/emission/format";
import type { PollutantForecast } from "@/lib/emission/prediction";
import { useAppData } from "@/state/AppDataContext";

export const Route = createFileRoute("/prediction")({
  head: () => ({
    meta: [
      { title: "AI Prediction | EmissionWise" },
      { name: "description", content: "Separate linear regression models predict NOx, SOx and PM for the next demonstration time interval." },
      { property: "og:title", content: "AI Prediction | EmissionWise" },
      { property: "og:description", content: "Separate linear regression models predict NOx, SOx and PM for the next demonstration time interval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PredictionPage,
});

function PredictionPage() {
  const { facilityId, pollutant, forecasts, facilityRecords } = useAppData();
  const result = forecasts[pollutant];

  return (
    <>
      <PageHeader
        title="AI Prediction"
        description="A separate multiple linear regression model is trained in your browser for each pollutant, using the selected facility's history."
      >
        <SelectionBar showPollutant />
      </PageHeader>

      {result.ok ? (
        <>
          <ForecastView forecast={result.forecast} facilityId={facilityId} />
          <WhatIfPredictor
            key={`${facilityId}-${pollutant}-${result.forecast.latestTimestamp}`}
            forecast={result.forecast}
            facilityRecords={facilityRecords}
          />
        </>
      ) : (
        <EmptyState message={`A prediction cannot be made. ${result.reason}`} />
      )}

      <Note tone="caution">
        These results come from simulated data. Model performance on simulated data does not
        establish performance on actual industrial facilities, and no scientific accuracy or
        real-world validation is claimed.
      </Note>
    </>
  );
}

function ForecastView({ forecast, facilityId }: { forecast: PollutantForecast; facilityId: string }) {
  const label = POLLUTANT_INFO[forecast.pollutant].label;
  const interval = formatInterval(forecast.intervalMinutes);
  const betterThanNaive = forecast.mae < forecast.baselineMae;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={`Latest ${label}`}
          value={formatNumber(forecast.latestValue)}
          unit={EMISSION_UNIT}
          hint={formatTimestamp(forecast.latestTimestamp)}
        />
        <StatCard
          label={`Predicted ${label}`}
          value={formatNumber(forecast.nextValue)}
          unit={EMISSION_UNIT}
          hint={`For ${formatTimestamp(forecast.nextTimestamp)}`}
        />
        <StatCard
          label="Predicted change"
          value={formatSignedPercent(forecast.changePct)}
          hint={`Prototype indicator: ${forecast.direction}`}
        />
        <StatCard label="MAE (test)" value={formatNumber(forecast.mae, 2)} unit={EMISSION_UNIT} hint="Average error size" />
        <StatCard label="RMSE (test)" value={formatNumber(forecast.rmse, 2)} unit={EMISSION_UNIT} hint="Penalises large errors" />
      </div>

      <Panel
        title={`Historical versus predicted ${label}`}
        description={`Facility ${facilityId}. Prediction period: the next demonstration time interval (${interval}), ending ${formatTimestamp(forecast.nextTimestamp)}.`}
      >
        <HistoricalVsPredictedChart forecast={forecast} />
        <p className="mt-3 text-xs text-muted-foreground">
          The chart shows the most recent readings. Points to the right of the "Test period starts"
          line were never seen by the model during training.
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="What this prediction means">
          <div className="space-y-3 text-sm leading-relaxed text-foreground">
            <p>
              Using the operating and weather values of the latest reading, the {label} model
              estimates <span className="font-semibold">{formatNumber(forecast.nextValue)} {EMISSION_UNIT}</span>{" "}
              for the next {interval}. That is {formatSignedPercent(forecast.changePct)} compared
              with the latest reading.
            </p>
            <p>
              On the test period the model was wrong by {formatNumber(forecast.mae, 2)} {EMISSION_UNIT}{" "}
              on average (MAE), so the estimate can easily be off by about that much.
            </p>
            <p>
              For comparison, simply guessing "the next value equals the current value" gave an
              average error of {formatNumber(forecast.baselineMae, 2)} {EMISSION_UNIT} on the same
              test period. {betterThanNaive
                ? "The model did better than this simple guess here."
                : "The model did not beat this simple guess here, so treat this prediction with extra caution."}
            </p>
          </div>
        </Panel>

        <Panel title="How the model was trained and tested">
          <dl className="space-y-2 text-sm">
            {[
              ["Model", "Multiple linear regression (least squares)"],
              ["Inputs", "Fuel, load, temperature, pressure, wind speed, humidity, ambient temperature"],
              ["Target", `${label} at the next reading`],
              ["Split", "Time-ordered: first 80% train, last 20% test"],
              ["Training pairs", String(forecast.trainSize)],
              ["Test pairs", String(forecast.testSize)],
              ["Test period starts", formatTimestamp(forecast.firstTestTimestamp)],
              ["Readings skipped as invalid", String(forecast.skippedRecords)],
            ].map(([term, detail]) => (
              <div key={term} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">{term}</dt>
                <dd className="text-right font-medium text-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
