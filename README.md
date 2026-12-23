# EmissionWise

**Predict. Understand. Support Reduction.**

An explainable AI prototype for industrial air pollution (NOx, SOx and PM). It predicts the next
reading for each pollutant, shows which inputs the model relies on, suggests mitigation actions for
engineers to review, and compares before and after readings.

> Prototype demonstration using simulated industrial data. No live industrial sensors or actual
> ONGC systems are connected.

Everything runs in the browser. There is no sign-in, no API key and no server-side data.

## How to run it

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install      # download the dependencies (once)
npm run dev      # start the app, then open the address it prints
npm run test     # run the calculation tests
npm run build    # make a production build
```

## Folder structure

```text
src/
  lib/emission/            THE LOGIC (plain TypeScript, no screens)
    types.ts               shape of one data record
    constants.ts           industries, pollutants, model inputs, prototype notice
    syntheticData.ts       DATASET GENERATION: seeded simulator, 12 facilities x 132 hourly readings
    processing.ts          DATA PROCESSING: sorting, filtering, validity checks, percentiles
    csv.ts                 CSV upload validation and CSV download
    regression.ts          MODEL TRAINING: multiple linear regression, MAE, RMSE
    prediction.ts          PREDICTION: time-ordered 80/20 split, next-interval forecast
    explainability.ts      FEATURE IMPORTANCE and per-input contributions
    recommendations.ts     RECOMMENDATION LOGIC: transparent IF-THEN rules
    impact.ts              IMPACT VERIFICATION: before/after reduction formula
    format.ts              number and date display helpers
  state/AppDataContext.tsx shared dataset and selections (saved in local storage)
  components/
    layout/                sidebar, top bar, prototype notice
    common/                cards, selectors, recommendation card
    charts/                Recharts charts
    data/                  data table, CSV buttons, validation report
    prediction/            "try your own inputs" form
    verification/          before/after calculator
  routes/                  ONE FILE PER PAGE
    index.tsx              Overview Dashboard
    data.tsx               Industrial Data
    prediction.tsx         AI Prediction
    explain.tsx            Explainable Analysis
    recommendations.tsx    Mitigation Recommendations
    verification.tsx       Impact Verification
    how-it-works.tsx       How It Works
    about.tsx              About the Project
  test/emission.test.ts    tests for the calculations
```

## How the data flows

```text
syntheticData.ts / CSV upload
        |
AppDataContext (dataset + selected industry, facility, pollutant)
        |
processing.ts -> prediction.ts (uses regression.ts) -> explainability.ts
                        |
                recommendations.ts          impact.ts (before/after)
        |
routes/*.tsx pages and charts
```

## Technology

React, TypeScript, Vite (through TanStack Start for page routing), Tailwind CSS, Recharts and
Lucide icons.

## Honest limits

- All demonstration data is simulated.
- Model scores on simulated data say nothing about real facilities.
- Feature importance shows model associations, not proven causes.
- Recommendations are suggestions for qualified engineers. The software never controls equipment.
- No regulatory thresholds are used. "Increase / decrease / stable" are prototype indicators.
