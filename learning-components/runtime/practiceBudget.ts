/** A trial in progress always finishes. Call only between trials. */
export function practiceBudgetReached(seconds: number, budget: number) {
  return budget >= 1 && seconds >= budget;
}
