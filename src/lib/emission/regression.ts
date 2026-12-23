// MODEL TRAINING: MULTIPLE LINEAR REGRESSION
// ------------------------------------------
// A linear regression model predicts a number as:
//
//     prediction = intercept + c1 * input1 + c2 * input2 + ... + cn * inputN
//
// "Training" means finding the coefficients c1..cn that make the predictions
// as close as possible to the known answers (least squares).
//
// Steps used here:
//   1. Standardise every input: z = (value - mean) / standard deviation.
//      All inputs are then on the same scale, so coefficients are comparable.
//   2. Solve the "normal equations"  (ZᵀZ) c = Zᵀ(y - mean of y).
//   3. The intercept is simply the mean of y, because standardised inputs
//      have a mean of zero.
//
// Everything runs in the browser. No external AI service is used.

export interface LinearModel {
  /** Mean of each input in the training data. */
  means: number[];
  /** Standard deviation of each input in the training data. */
  stds: number[];
  /** One coefficient per standardised input. */
  coefficients: number[];
  /** Prediction when every input equals its training average. */
  intercept: number;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function standardDeviation(values: number[], avg: number): number {
  if (values.length === 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Solves A x = b using Gaussian elimination with partial pivoting.
 * Returns null when the system has no unique solution.
 */
export function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  // Work on an "augmented" copy: each row is [A row | b value].
  const rows: number[][] = A.map((row, i) => [...row, b[i] ?? 0]);

  for (let col = 0; col < n; col++) {
    // Pick the row with the largest value in this column (more stable).
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(rows[r]?.[col] ?? 0) > Math.abs(rows[pivotRow]?.[col] ?? 0)) pivotRow = r;
    }
    const pivot = rows[pivotRow];
    const current = rows[col];
    if (!pivot || !current) return null;
    rows[col] = pivot;
    rows[pivotRow] = current;

    const pivotValue = pivot[col] ?? 0;
    if (Math.abs(pivotValue) < 1e-12) return null;

    // Remove this column from every row below.
    for (let r = col + 1; r < n; r++) {
      const row = rows[r];
      if (!row) continue;
      const factor = (row[col] ?? 0) / pivotValue;
      for (let c = col; c <= n; c++) {
        row[c] = (row[c] ?? 0) - factor * (pivot[c] ?? 0);
      }
    }
  }

  // Back-substitution: solve from the last row upwards.
  const x: number[] = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    const row = rows[r];
    if (!row) return null;
    let sum = row[n] ?? 0;
    for (let c = r + 1; c < n; c++) sum -= (row[c] ?? 0) * (x[c] ?? 0);
    x[r] = sum / (row[r] ?? 1);
  }
  return x;
}

/**
 * Trains a multiple linear regression model.
 * @param X one row per training example, one column per input variable
 * @param y the known answer for each row
 * @param ridge a very small stabiliser added to the diagonal so the equations
 *              can still be solved when two inputs move almost identically
 */
export function trainLinearRegression(X: number[][], y: number[], ridge = 1e-6): LinearModel {
  const featureCount = X[0]?.length ?? 0;
  const n = X.length;

  // 1. Mean and standard deviation of every input column.
  const means: number[] = [];
  const stds: number[] = [];
  for (let j = 0; j < featureCount; j++) {
    const column = X.map((row) => row[j] ?? 0);
    const avg = mean(column);
    const sd = standardDeviation(column, avg);
    means.push(avg);
    // A constant column (sd = 0) carries no information. Using 1 avoids a
    // division by zero; its standardised values are all 0, so its coefficient
    // ends up as 0.
    stds.push(sd > 1e-9 ? sd : 1);
  }

  // 2. Standardise inputs and centre the target.
  const Z = X.map((row) => row.map((v, j) => (v - (means[j] ?? 0)) / (stds[j] ?? 1)));
  const yMean = mean(y);
  const yCentred = y.map((v) => v - yMean);

  // 3. Build the normal equations (ZᵀZ + ridge·I) c = Zᵀy.
  const ZtZ: number[][] = [];
  const Zty: number[] = [];
  for (let j = 0; j < featureCount; j++) {
    const row: number[] = [];
    for (let k = 0; k < featureCount; k++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += (Z[i]?.[j] ?? 0) * (Z[i]?.[k] ?? 0);
      row.push(j === k ? sum + ridge * n : sum);
    }
    ZtZ.push(row);
    let sumY = 0;
    for (let i = 0; i < n; i++) sumY += (Z[i]?.[j] ?? 0) * (yCentred[i] ?? 0);
    Zty.push(sumY);
  }

  // 4. Solve for the coefficients.
  const coefficients = solveLinearSystem(ZtZ, Zty) ?? new Array<number>(featureCount).fill(0);

  return { means, stds, coefficients, intercept: yMean };
}

/** PREDICTION: applies a trained model to one set of inputs. */
export function predictWithModel(model: LinearModel, inputs: number[]): number {
  let result = model.intercept;
  for (let j = 0; j < model.coefficients.length; j++) {
    const z = ((inputs[j] ?? 0) - (model.means[j] ?? 0)) / (model.stds[j] ?? 1);
    result += (model.coefficients[j] ?? 0) * z;
  }
  return result;
}

/** MAE: the average size of the prediction error, in the pollutant's own unit. */
export function meanAbsoluteError(actual: number[], predicted: number[]): number {
  if (actual.length === 0) return 0;
  const total = actual.reduce((sum, a, i) => sum + Math.abs(a - (predicted[i] ?? 0)), 0);
  return total / actual.length;
}

/** RMSE: like MAE, but large errors are punished more because errors are squared. */
export function rootMeanSquaredError(actual: number[], predicted: number[]): number {
  if (actual.length === 0) return 0;
  const total = actual.reduce((sum, a, i) => sum + (a - (predicted[i] ?? 0)) ** 2, 0);
  return Math.sqrt(total / actual.length);
}
