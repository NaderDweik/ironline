import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateOneRepMax, percentTable, loadPlates } from '../src/features/one-rep-max/logic';

test('Epley estimate for 5 reps at 100 kg rounds to the nearest 0.5 kg', () => {
  // 100 * (1 + 5/30) = 116.67
  assert.equal(estimateOneRepMax(100, 5), 116.5);
});

test('Brzycki estimate for 5 reps at 100 kg', () => {
  // 100 * 36 / 32 = 112.5
  assert.equal(estimateOneRepMax(100, 5, 'brzycki'), 112.5);
});

test('one rep returns the weight itself, not a formula result', () => {
  assert.equal(estimateOneRepMax(140, 1), 140);
  assert.equal(estimateOneRepMax(140, 1, 'brzycki'), 140);
});

test('estimates grow with reps and the two formulas stay close below 10 reps', () => {
  const epley = [2, 4, 6, 8, 10].map((r) => estimateOneRepMax(80, r) ?? 0);
  assert.deepEqual(epley, [...epley].sort((a, b) => a - b));
  const brz = estimateOneRepMax(80, 8, 'brzycki') ?? 0;
  assert.ok(Math.abs(brz - (estimateOneRepMax(80, 8) ?? 0)) < 5);
});

test('estimate rejects inputs outside the model', () => {
  assert.equal(estimateOneRepMax(0, 5), null);
  assert.equal(estimateOneRepMax(-10, 5), null);
  assert.equal(estimateOneRepMax(NaN, 5), null);
  assert.equal(estimateOneRepMax(Infinity, 5), null);
  assert.equal(estimateOneRepMax(1001, 5), null);
  assert.equal(estimateOneRepMax(100, 0), null);
  assert.equal(estimateOneRepMax(100, 13), null);
  assert.equal(estimateOneRepMax(100, 2.5), null);
});

test('percentage table covers 50 to 100 percent in 5 point steps', () => {
  const rows = percentTable(120);
  assert.equal(rows.length, 11);
  assert.equal(rows[0].percent, 50);
  assert.equal(rows[0].kg, 60);
  assert.equal(rows[rows.length - 1].kg, 120);
  assert.equal(percentTable(100, [85])[0].kg, 85);
});

test('percentage table rounds awkward values and refuses a non-positive max', () => {
  assert.equal(percentTable(101, [55])[0].kg, 55.5);
  assert.deepEqual(percentTable(0), []);
  assert.deepEqual(percentTable(NaN), []);
});

test('plates for 60 kg on a 20 kg bar are one 20 kg plate per side', () => {
  assert.deepEqual(loadPlates(60), { perSide: [20], loaded: 60, remainder: 0 });
});

test('plates use the heaviest first and can load 1.25 kg steps', () => {
  const r = loadPlates(62.5);
  assert.ok(r);
  assert.deepEqual(r.perSide, [20, 1.25]);
  assert.equal(r.remainder, 0);
});

test('an empty bar is loaded with no plates', () => {
  assert.deepEqual(loadPlates(20), { perSide: [], loaded: 20, remainder: 0 });
});

test('a load the plates cannot make reports what is left over', () => {
  const r = loadPlates(50, 20, [25, 20]);
  assert.ok(r);
  assert.deepEqual(r.perSide, []);
  assert.equal(r.loaded, 20);
  assert.equal(r.remainder, 30);
});

test('loaded weight never exceeds the target', () => {
  for (let t = 20; t <= 200; t += 1.25) {
    const r = loadPlates(t);
    assert.ok(r);
    assert.ok(r.loaded <= t + 1e-9, `target ${t} loaded ${r.loaded}`);
    assert.ok(Math.abs(r.loaded + r.remainder - t) < 1e-9);
  }
});

test('targets below the bar or above the cap are refused', () => {
  assert.equal(loadPlates(19), null);
  assert.equal(loadPlates(401), null);
  assert.equal(loadPlates(NaN), null);
});
