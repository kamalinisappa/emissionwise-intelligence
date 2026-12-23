import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/PageHeader";
import { Note } from "@/components/common/Panel";
import { SelectionBar } from "@/components/common/SelectionBar";
import { ReductionCalculator } from "@/components/verification/ReductionCalculator";
import { useAppData } from "@/state/AppDataContext";

export const Route = createFileRoute("/verification")({
  head: () => ({
    meta: [
      { title: "Impact Verification | EmissionWise" },
      { name: "description", content: "Compare before-action and after-action emission readings and calculate absolute and percentage reduction." },
      { property: "og:title", content: "Impact Verification | EmissionWise" },
      { property: "og:description", content: "Compare before-action and after-action emission readings and calculate absolute and percentage reduction." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerificationPage,
});

function VerificationPage() {
  const { facilityId, pollutant, facilityRecords, source } = useAppData();

  return (
    <>
      <PageHeader
        title="Impact Verification"
        description="Check whether emissions were lower after a mitigation action by comparing a before reading with an after reading."
      >
        <SelectionBar showPollutant />
      </PageHeader>

      <Note>
        Formula used: Percentage Reduction = ((Before - After) / Before) × 100.{" "}
        {source.kind === "demo"
          ? "Readings selected from the dataset are simulated demonstration values. Readings you type are marked as entered by you."
          : "Readings selected from the dataset come from the uploaded file. Readings you type are marked as entered by you."}
      </Note>

      {/* The key resets the form when the facility, pollutant or dataset changes. */}
      <ReductionCalculator
        key={`${facilityId}-${pollutant}-${source.label}-${facilityRecords.length}`}
        facilityRecords={facilityRecords}
        pollutant={pollutant}
        datasetIsSimulated={source.kind === "demo"}
      />
    </>
  );
}
