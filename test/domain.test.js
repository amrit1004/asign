import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, listScores } from '../src/core/scores.js';
import { computePrizePools } from '../src/core/draw.js';
import { validateCharityPercent } from '../src/core/charity.js';

test('rolling score logic retains latest 5', () => {
  const scores = [];
  const userId = 101;
  addScore(scores, userId, 20, '2026-01-01');
  addScore(scores, userId, 21, '2026-01-02');
  addScore(scores, userId, 22, '2026-01-03');
  addScore(scores, userId, 23, '2026-01-04');
  addScore(scores, userId, 24, '2026-01-05');
  addScore(scores, userId, 25, '2026-01-06');

  const result = listScores(scores, userId);
  assert.equal(result.length, 5);
  assert.deepEqual(result.map((r) => r.score), [25, 24, 23, 22, 21]);
});

test('charity percent requires minimum 10', () => {
  assert.throws(() => validateCharityPercent(9));
  assert.equal(validateCharityPercent(15), 15);
});

test('prize pool split respects ratio and rollover', () => {
  const pools = computePrizePools(1000, 200);
  assert.equal(pools.five, 600);
  assert.equal(pools.four, 350);
  assert.equal(pools.three, 250);
});
