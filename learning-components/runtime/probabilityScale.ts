/** Shared conversion between probabilities and logits for recorded observations. */
export function probabilityLogit(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error('Expectation coverage must be a finite probability');
  }
  const bounded = Math.min(0.9999, Math.max(0.0001, value));
  return Math.log(bounded / (1 - bounded));
}

export function logistic(logit: number): number {
  if (!Number.isFinite(logit)) throw new Error('SPARC model logit must be finite');
  return 1 / (1 + Math.exp(-logit));
}
