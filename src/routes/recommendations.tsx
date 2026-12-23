import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, Note, Panel } from "@/components/common/Panel";
import { RecommendationCard } from "@/components/common/RecommendationCard";
import { SelectionBar } from "@/components/common/SelectionBar";
import { POLLUTANT_INFO } from "@/lib/emission/constants";
import { TREND_THRESHOLD_PCT } from "@/lib/emission/prediction";
import { UPPER_RANGE_PERCENTILE } from "@/lib/emission/recommendations";
import { useAppData } from "@/state/AppDataContext";

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: "Mitigation Recommendations | EmissionWise" },
      { name: "description", content: "Transparent rule-based mitigation suggestions for engineers, based on the selected pollutant prediction." },
      { property: "og:title", content: "Mitigation Recommendations | EmissionWise" },
      { property: "og:description", content: "Transparent rule-based mitigation suggestions for engineers, based on the selected pollutant prediction." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RecommendationsPage,
});

function RecommendationsPage() {
  const { pollutant, facilityId, forecasts, recommendations } = useAppData();
  const result = forecasts[pollutant];
  const list = recommendations[pollutant];
  const label = POLLUTANT_INFO[pollutant].label;

  return (
    <>
      <PageHeader
        title="Mitigation Recommendations"
        description="Suggestions produced by simple, visible rules from the selected pollutant, its predicted trend and the latest operating inputs."
      >
        <SelectionBar showPollutant />
      </PageHeader>

      <Note tone="caution">
        Recommendations are decision-support suggestions for qualified engineers to review. They are
        not guaranteed solutions, and this software never automatically controls industrial
        equipment.
      </Note>

      {result.ok ? (
        <section className="space-y-4" aria-label={`${label} recommendations for ${facilityId}`}>
          <h2 className="text-base font-semibold text-foreground">
            {label} suggestions for facility {facilityId}
          </h2>
          {list.map((recommendation) => (
            <RecommendationCard key={recommendation.id} recommendation={recommendation} />
          ))}
        </section>
      ) : (
        <EmptyState message={`Recommendations need a prediction first. ${result.reason}`} />
      )}

      <Panel
        title="How these suggestions are chosen"
        description="No AI is used in this step. Each suggestion comes from one of these rules, which compare the facility only with its own history."
      >
        <ul className="space-y-2 text-sm leading-relaxed text-foreground">
          <li>
            <span className="font-medium">Rule A:</span> the model predicts a rise of more than{" "}
            {TREND_THRESHOLD_PCT}% for the next interval.
          </li>
          <li>
            <span className="font-medium">Rule B:</span> a related operating input (temperature for
            NOx, fuel for SOx, load for PM) is in the top {100 - UPPER_RANGE_PERCENTILE}% of this
            facility's own readings.
          </li>
          <li>
            <span className="font-medium">Rule C:</span> the predicted value is in the top{" "}
            {100 - UPPER_RANGE_PERCENTILE}% of this facility's own past readings.
          </li>
          <li>
            <span className="font-medium">Rule D:</span> the operating input the model weights most
            is pushing the prediction upwards (shown only alongside another rule).
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          The {TREND_THRESHOLD_PCT}% and top {100 - UPPER_RANGE_PERCENTILE}% values are prototype
          settings chosen for this demonstration. They are not regulatory limits or official
          compliance classifications.
        </p>
      </Panel>
    </>
  );
}
