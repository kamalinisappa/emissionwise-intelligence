import { POLLUTANT_INFO } from "@/lib/emission/constants";
import type { Recommendation } from "@/lib/emission/recommendations";

/** One rule-based suggestion with the five required parts. */
export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  return (
    <article className="rounded-lg border bg-card p-5" data-testid="recommendation-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
          {POLLUTANT_INFO[recommendation.pollutant].label}
        </span>
        <span className="text-xs text-muted-foreground">{recommendation.rule}</span>
      </div>
      <h3 className="mt-3 text-base font-semibold text-foreground">{recommendation.action}</h3>

      <dl className="mt-4 grid gap-4 text-sm md:grid-cols-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Observed or predicted concern
          </dt>
          <dd className="mt-1 text-foreground">{recommendation.concern}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Relevant input information
          </dt>
          <dd className="mt-1 space-y-0.5 text-foreground">
            {recommendation.relevantInputs.map((input) => (
              <p key={input.label}>
                {input.label}: <span className="font-medium">{input.value}</span>
              </p>
            ))}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Reason for the suggestion
          </dt>
          <dd className="mt-1 text-foreground">{recommendation.reason}</dd>
        </div>
      </dl>
    </article>
  );
}
