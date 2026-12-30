// Wald selector v1. Keep this module independent of both hosts and their RNGs.
// Rank in input order. The caller supplies logits to avoid probability round trips.
export function waldSelection(policy, logits, targetLogit, recent) {
  if (!['OET', 'OETless', 'OETminN', 'OETlessminN'].includes(policy)
    || !Number.isFinite(targetLogit) || !logits.length || recent.length !== logits.length) {
    throw new Error('Invalid Wald selection inputs');
  }
  const ceiling = policy.startsWith('OETless');
  const exclude = policy.endsWith('minN') && recent.some(value => !value);
  let closest = -1;
  let distance = Infinity;
  let below = -1;
  for (let i = 0; i < logits.length; i++) {
    if (exclude && recent[i]) continue;
    const value = logits[i];
    if (typeof value !== 'number' || Number.isNaN(value)) throw new Error('Invalid candidate logit');
    const delta = Math.abs(value - targetLogit);
    if (closest < 0 || delta < distance) {
      closest = i;
      distance = delta;
    }
    if (value <= targetLogit && (below < 0 || value > logits[below])) below = i;
  }
  return ceiling && below >= 0 ? below : closest;
}
