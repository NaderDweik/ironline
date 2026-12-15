import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSession,
  localDay,
  isValidDay,
  sessionEstimate,
  personalBests,
  beatsBest,
  progressSeries,
  parseStored,
  type Session,
} from '../src/features/lift-log/logic';

const TODAY = '2026-12-15';
const s = (id: string, lift: Session['lift'], date: string, sets: Session['sets']): Session => ({ id, lift, date, sets });

test('localDay uses the local calendar, so late evening stays on the same day', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDay(new Date(2026, 11, 31, 0, 0)), '2026-12-31');
});

test('isValidDay rejects impossible dates, bad shapes and the future', () => {
  assert.equal(isValidDay('2026-02-28', TODAY), true);
  assert.equal(isValidDay('2026-02-29', TODAY), false, '2026 is not a leap year');
  assert.equal(isValidDay('2024-02-29', TODAY), true);
  assert.equal(isValidDay('2026-13-01', TODAY), false);
  assert.equal(isValidDay('15/12/2026', TODAY), false);
  assert.equal(isValidDay('2026-12-16', TODAY), false, 'future days are refused');
  assert.equal(isValidDay(TODAY, TODAY), true);
});

test('checkSession returns the first problem it finds', () => {
  const good = { lift: 'squat', date: TODAY, sets: [{ reps: 5, kg: 100 }] };
  assert.equal(checkSession(good, TODAY).ok, true);
  assert.deepEqual(checkSession({ ...good, lift: 'curl' }, TODAY), { ok: false, error: 'lift' });
  assert.deepEqual(checkSession({ ...good, date: '2026-12-20' }, TODAY), { ok: false, error: 'date' });
  assert.deepEqual(checkSession({ ...good, sets: [] }, TODAY), { ok: false, error: 'sets' });
  assert.deepEqual(checkSession({ ...good, sets: Array(11).fill({ reps: 1, kg: 10 }) }, TODAY), { ok: false, error: 'sets' });
  assert.deepEqual(checkSession({ ...good, sets: [{ reps: 0, kg: 100 }] }, TODAY), { ok: false, error: 'reps' });
  assert.deepEqual(checkSession({ ...good, sets: [{ reps: 2.5, kg: 100 }] }, TODAY), { ok: false, error: 'reps' });
  assert.deepEqual(checkSession({ ...good, sets: [{ reps: 5, kg: 100.25 }] }, TODAY), { ok: false, error: 'kg' });
  assert.deepEqual(checkSession({ ...good, sets: [{ reps: 5, kg: NaN }] }, TODAY), { ok: false, error: 'kg' });
  assert.deepEqual(checkSession({ ...good, sets: [{ reps: 5, kg: 0 }] }, TODAY), { ok: false, error: 'kg' });
});

test('checkSession copies the sets so later edits cannot reach the stored data', () => {
  const sets = [{ reps: 5, kg: 80 }];
  const r = checkSession({ lift: 'bench', date: TODAY, sets }, TODAY);
  assert.ok(r.ok);
  sets[0].kg = 999;
  assert.equal(r.session.sets[0].kg, 80);
});

test('session estimate is the best set, and sets above 12 reps do not count', () => {
  // 100 kg x 5 gives 116.5 (Epley); 60 kg x 10 gives 80.0. Best is 116.5.
  assert.equal(sessionEstimate({ sets: [{ reps: 10, kg: 60 }, { reps: 5, kg: 100 }] }), 116.5);
  assert.equal(sessionEstimate({ sets: [{ reps: 20, kg: 60 }] }), null);
});

test('personal bests report the heaviest set and the best estimate, with their days', () => {
  const sessions = [
    s('a', 'squat', '2026-03-01', [{ reps: 5, kg: 100 }]),
    s('b', 'squat', '2026-04-01', [{ reps: 3, kg: 110 }]),
    s('c', 'bench', '2026-05-01', [{ reps: 5, kg: 200 }]),
    s('d', 'squat', '2026-05-10', [{ reps: 1, kg: 110 }]),
  ];
  const b = personalBests(sessions, 'squat');
  assert.deepEqual(b.heaviest, { kg: 110, reps: 3, date: '2026-04-01' }, 'a tie keeps the earliest day');
  // 110 x 3 gives 121.0 by Epley, which beats 100 x 5 (116.5) and 110 x 1 (110)
  assert.deepEqual(b.estimate, { kg: 121, date: '2026-04-01' });
  assert.deepEqual(personalBests([], 'press'), { heaviest: null, estimate: null });
});

test('a new session is a personal best only when its estimate beats the record', () => {
  const sessions = [s('a', 'squat', '2026-03-01', [{ reps: 5, kg: 100 }])];
  assert.equal(beatsBest(sessions, { lift: 'squat', sets: [{ reps: 5, kg: 105 }] }), true);
  assert.equal(beatsBest(sessions, { lift: 'squat', sets: [{ reps: 5, kg: 100 }] }), false);
  assert.equal(beatsBest(sessions, { lift: 'bench', sets: [{ reps: 5, kg: 40 }] }), true, 'first session for a lift');
  assert.equal(beatsBest([], { lift: 'squat', sets: [{ reps: 20, kg: 40 }] }), false);
});

test('progress has one point per day, the best that day, oldest first', () => {
  const sessions = [
    s('a', 'deadlift', '2026-06-02', [{ reps: 5, kg: 120 }]),
    s('b', 'deadlift', '2026-06-01', [{ reps: 5, kg: 100 }]),
    s('c', 'deadlift', '2026-06-02', [{ reps: 3, kg: 130 }]),
    s('d', 'squat', '2026-06-03', [{ reps: 5, kg: 300 }]),
  ];
  const p = progressSeries(sessions, 'deadlift');
  assert.deepEqual(p.map((x) => x.date), ['2026-06-01', '2026-06-02']);
  assert.equal(p[1].kg, 143, 'best of 120 x 5 (140) and 130 x 3 (143)');
});

test('stored data that is not valid is dropped, the rest is kept', () => {
  const raw = [
    { id: 'ok', lift: 'squat', date: '2026-01-01', sets: [{ reps: 5, kg: 100 }] },
    { id: '', lift: 'squat', date: '2026-01-01', sets: [{ reps: 5, kg: 100 }] },
    { id: 'future', lift: 'squat', date: '2030-01-01', sets: [{ reps: 5, kg: 100 }] },
    { id: 'badlift', lift: 'curl', date: '2026-01-01', sets: [{ reps: 5, kg: 100 }] },
    { id: 'nosets', lift: 'squat', date: '2026-01-01' },
    'junk',
    null,
  ];
  assert.deepEqual(parseStored(raw, TODAY).map((x) => x.id), ['ok']);
  assert.deepEqual(parseStored('not an array', TODAY), []);
  assert.deepEqual(parseStored(null, TODAY), []);
});
