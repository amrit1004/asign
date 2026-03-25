export function validateScore(score) {
  const n = Number(score);
  if (!Number.isInteger(n) || n < 1 || n > 45) {
    throw new Error('Score must be an integer between 1 and 45');
  }
  return n;
}

export function addScore(scores, userId, score, date) {
  const stableford = validateScore(score);
  const playedAt = new Date(date);
  if (Number.isNaN(playedAt.getTime())) {
    throw new Error('Invalid score date');
  }

  scores.push({ userId, score: stableford, date: playedAt.toISOString() });

  const userScores = scores
    .filter((s) => s.userId === userId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const keep = userScores.slice(0, 5);
  const keepSet = new Set(keep.map((s) => `${s.userId}-${s.score}-${s.date}`));

  for (let i = scores.length - 1; i >= 0; i--) {
    const s = scores[i];
    if (s.userId !== userId) continue;
    const key = `${s.userId}-${s.score}-${s.date}`;
    if (!keepSet.has(key)) scores.splice(i, 1);
  }

  return keep;
}

export function listScores(scores, userId) {
  return scores
    .filter((s) => s.userId === userId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}
