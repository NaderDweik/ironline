import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exampleRecap, hasSaved, recapFor } from '../src/features/year-in-iron/logic';
import type { Session } from '../src/features/lift-log/logic';

const session = (id: string, lift: Session['lift'], date: string, sets: Session['sets']): Session => ({ id, lift, date, sets });
const saved: Session[] = [
  session('a', 'squat', '2026-03-12', [{ reps: 3, kg: 140 }, { reps: 5, kg: 100 }]),
  session('b', 'squat', '2026-03-12', [{ reps: 2, kg: 150 }]),
  session('c', 'bench', '2026-05-02', [{ reps: 5, kg: 95.5 }]),
  session('d', 'squat', '2025-11-20', [{ reps: 1, kg: 200 }]),
];

test('a year counts only its own sessions and distinct days', () => {
  const r = recapFor(saved, [], 2026, 2026);
  assert.equal(r.sessions, 3);
  assert.equal(r.days, 2, 'two sessions on 12 March count as one training day');
  assert.equal(r.example, false);
});

test('tonnage is reps times kg over every set, rounded to whole kilograms', () => {
  // 3*140 + 5*100 + 2*150 + 5*95.5 = 420 + 500 + 300 + 477.5 = 1697.5 -> 1698
  assert.equal(recapFor(saved, [], 2026, 2026).tonnage, 1698);
  assert.equal(recapFor(saved, [], 2025, 2026).tonnage, 200);
});

test('personal bests are the heaviest set of each lift in that year', () => {
  const r = recapFor(saved, [], 2026, 2026);
  assert.deepEqual(r.bests, [
    { lift: 'squat', kg: 150, reps: 2, date: '2026-03-12' },
    { lift: 'bench', kg: 95.5, reps: 5, date: '2026-05-02' },
  ]);
  assert.deepEqual(recapFor(saved, [], 2025, 2026).bests, [{ lift: 'squat', kg: 200, reps: 1, date: '2025-11-20' }]);
});

test('bookings are not dated, so they are only counted for the current year', () => {
  assert.equal(recapFor(saved, ['d0-1', 'd2-3'], 2026, 2026).classes, 2);
  assert.equal(recapFor(saved, ['d0-1', 'd2-3'], 2025, 2026).classes, null);
});

test('a year with nothing saved is an honest zero, not an invented number', () => {
  const r = recapFor([], [], 2025, 2026);
  assert.deepEqual([r.sessions, r.days, r.tonnage, r.bests.length], [0, 0, 0, 0]);
});

test('the sample is labelled as an example and nothing is saved yet', () => {
  assert.equal(exampleRecap(2026).example, true);
  assert.equal(exampleRecap(2026).bests[0].date.startsWith('2026-'), true);
  assert.equal(hasSaved([], []), false);
  assert.equal(hasSaved([], ['d0-1']), true);
  assert.equal(hasSaved(saved, []), true);
});
