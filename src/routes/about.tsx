import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/PageHeader";
import { Note, Panel } from "@/components/common/Panel";
import { INDUSTRIES, PROTOTYPE_NOTICE } from "@/lib/emission/constants";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Project | EmissionWise" },
      { name: "description", content: "EmissionWise is an AI-based industrial environmental monitoring and decision support prototype." },
      { property: "og:title", content: "About the Project | EmissionWise" },
      { property: "og:description", content: "EmissionWise is an AI-based industrial environmental monitoring and decision support prototype." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AboutPage,
});

const CAPABILITIES = [
  ["Multi-pollutant prediction", "Separate models predict NOx, SOx and PM for the next time interval."],
  ["Explainable analysis", "Shows which inputs the model relies on for each prediction."],
  ["Mitigation recommendations", "Transparent rules suggest actions for engineers to review."],
  ["Impact verification", "Compares before and after readings to measure the change."],
] as const;

const FUTURE_SCOPE = [
  "Authorised real industrial sensor integration.",
  "Real historical industrial data.",
  "More advanced forecasting models.",
  "Additional pollutant support.",
  "Onshore and offshore deployment.",
];

function AboutPage() {
  return (
    <>
      <PageHeader title="About the Project" description="Predict. Understand. Support Reduction." />

      <Panel>
        <dl className="grid gap-5 text-sm md:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Project name</dt>
            <dd className="mt-1 text-base font-semibold text-foreground">EmissionWise</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Project category</dt>
            <dd className="mt-1 text-foreground">
              AI-based industrial environmental monitoring and decision support.
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Problem addressed</dt>
            <dd className="mt-1 text-foreground">
              The need for more proactive, predictive and explainable industrial air-pollution
              management.
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Target sectors</dt>
            <dd className="mt-1 text-foreground">Multiple industrial sectors: {INDUSTRIES.join(", ")}.</dd>
          </div>
        </dl>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Main capabilities">
          <ul className="space-y-3 text-sm">
            {CAPABILITIES.map(([name, detail]) => (
              <li key={name}>
                <p className="font-medium text-foreground">{name}</p>
                <p className="text-muted-foreground">{detail}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Future scope">
          <ul className="list-disc space-y-2 pl-5 text-sm text-foreground">
            {FUTURE_SCOPE.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <Note tone="caution">{PROTOTYPE_NOTICE}</Note>
    </>
  );
}
