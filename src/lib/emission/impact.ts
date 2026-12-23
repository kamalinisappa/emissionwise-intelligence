// IMPACT VERIFICATION
// -------------------
// Compares a "before" reading with an "after" reading.
//
//   Absolute reduction   = Before - After
//   Percentage reduction = ((Before - After) / Before) x 100
//
// The calculation only describes the difference between two readings. On its
// own it cannot prove that a particular action caused the change.

export type ReductionResult =
  | {
      ok: true;
      before: number;
      after: number;
      absoluteReduction: number;
      percentageReduction: number;
      outcome: "reduction" | "increase" | "no-change";
    }
  | { ok: false; error: string };

/** Turns typed text into a number, or null when it is empty or not a number. */
export function parseReading(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function calculateReduction(before: number | null, after: number | null): ReductionResult {
  if (before === null || after === null) {
    return { ok: false, error: "Enter a valid number for both the before and after readings." };
  }
  if (!Number.isFinite(before) || !Number.isFinite(after)) {
    return { ok: false, error: "Readings must be valid numbers." };
  }
  if (before < 0 || after < 0) {
    return { ok: false, error: "Readings cannot be negative." };
  }
  if (before === 0) {
    // Dividing by zero is impossible, so a percentage cannot be calculated.
    return {
      ok: false,
      error: "The before reading is zero, so a percentage reduction cannot be calculated.",
    };
  }
  const absoluteReduction = before - after;
  const percentageReduction = (absoluteReduction / before) * 100;
  const outcome =
    absoluteReduction > 0 ? "reduction" : absoluteReduction < 0 ? "increase" : "no-change";
  return { ok: true, before, after, absoluteReduction, percentageReduction, outcome };
}
