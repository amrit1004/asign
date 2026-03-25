import { DRAW_TIERS } from './constants.js';

export function randomDraw() {
  const out = new Set();
  while (out.size < 5) {
    out.add(Math.floor(Math.random() * 45) + 1);
  }
  return [...out].sort((a, b) => a - b);
}

export function weightedDraw(allScores) {
  const freq = new Map();
  for (const s of allScores) freq.set(s.score, (freq.get(s.score) || 0) + 1);
  const entries = [...freq.entries()].sort((a, b) => b[1] - a[1]);

  const picked = new Set();
  for (const [score] of entries) {
    picked.add(score);
    if (picked.size >= 5) break;
  }

  while (picked.size < 5) picked.add(Math.floor(Math.random() * 45) + 1);
  return [...picked].sort((a, b) => a - b);
}

export function matchCount(userScores, drawNumbers) {
  const set = new Set(drawNumbers);
  return userScores.filter((s) => set.has(s.score)).length;
}

export function computePrizePools(totalPrizeBase, rollover = 0) {
  return {
    five: Number((totalPrizeBase * DRAW_TIERS.five + rollover).toFixed(2)),
    four: Number((totalPrizeBase * DRAW_TIERS.four).toFixed(2)),
    three: Number((totalPrizeBase * DRAW_TIERS.three).toFixed(2)),
  };
}

export function splitTier(poolAmount, winnerCount) {
  if (winnerCount <= 0) return 0;
  return Number((poolAmount / winnerCount).toFixed(2));
}
