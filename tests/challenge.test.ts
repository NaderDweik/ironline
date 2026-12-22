import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LENGTH, MAX_PLANK_SECONDS, MAX_REPS, addDays, canTick, dateKey, dayNumber, isDateKey, isRecovery,
  parseState, startOn, streakAt, taskFor, toggleDay, type ChallengeState,
} from '../src/features/challenge/logic';

const st = (start: string, done: string[] = []): ChallengeState => ({ start, done });

test('dateKey uses the local calendar day, not UTC', () => {
  assert.equal(dateKey(new Date(2026, 11, 15, 23, 59)), '2026-12-15');
  assert.equal(dateKey(new Date(2026, 0, 1, 0, 0)), '2026-01-01');
});

test('isDateKey rejects impossible dates and junk', () => {
  assert.equal(isDateKey('2026-02-28'), true);
  assert.equal(isDateKey('2028-02-29'), true, 'leap day exists');
  assert.equal(isDateKey('2026-02-29'), false);
  assert.equal(isDateKey('2026-13-01'), false);
  assert.equal(isDateKey('2026-1-5'), false);
  assert.equal(isDateKey('15/12/2026'), false);
  assert.equal(isDateKey(20261215), false);
  assert.equal(isDateKey(null), false);
});

test('addDays crosses month, year and leap day', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-12-15', 0), '2026-12-15');
});

test('dayNumber is 1 on the start day and counts across a month boundary', () => {
  assert.equal(dayNumber('2026-12-15', '2026-12-15'), 1);
  assert.equal(dayNumber('2026-12-15', '2026-12-31'), 17);
  assert.equal(dayNumber('2026-12-15', '2027-01-13'), 30);
  assert.equal(dayNumber('2026-12-15', '2026-12-14'), 0, 'the day before the start is 0');
});

test('every seventh day is a recovery day', () => {
  const rest = Array.from({ length: LENGTH }, (_, i) => i + 1).filter(isRecovery);
  assert.deepEqual(rest, [7, 14, 21, 28]);
  assert.equal(isRecovery(0), false);
});

test('taskFor: recovery days rest, training stays within sensible limits', () => {
  assert.deepEqual(taskFor(7), { kind: 'rest' });
  assert.equal(taskFor(0), null);
  assert.equal(taskFor(31), null);
  for (let n = 1; n <= LENGTH; n++) {
    const t = taskFor(n);
    assert.ok(t);
    if (t.kind === 'train') {
      assert.ok(t.sets >= 2 && t.sets <= 3, `sets on day ${n}`);
      if (t.timed) assert.ok(t.amount <= MAX_PLANK_SECONDS, `plank on day ${n}`);
      else assert.ok(t.amount >= 6 && t.amount <= MAX_REPS, `reps on day ${n}`);
    }
  }
});

test('training moves rotate through all six, skipping recovery days', () => {
  const moves = [1, 2, 3, 4, 5, 6].map((n) => {
    const t = taskFor(n);
    return t && t.kind === 'train' ? t.id : '';
  });
  assert.equal(new Set(moves).size, 6);
  // day 8 is the first training day of week two, so it goes back to the first move
  const day8 = taskFor(8);
  assert.ok(day8 && day8.kind === 'train' && day8.id === moves[0]);
});

test('the streak counts ticked days and ignores today while it is still open', () => {
  const start = '2026-12-15';
  assert.equal(streakAt(st(start), '2026-12-15'), 0, 'nothing ticked');
  assert.equal(streakAt(st(start, ['2026-12-15']), '2026-12-15'), 1, 'today ticked');
  assert.equal(streakAt(st(start, ['2026-12-15', '2026-12-16']), '2026-12-16'), 2, 'today ticked and yesterday ticked');
  assert.equal(streakAt(st(start, ['2026-12-15', '2026-12-16']), '2026-12-17'), 2, 'yesterday and the day before count while today is open');
});

test('a missed training day breaks the streak, a missed recovery day does not', () => {
  const start = '2026-12-15';
  // days 1-6 done, 7 is recovery and not ticked, 8-9 done
  const done = [0, 1, 2, 3, 4, 5, 7, 8].map((i) => addDays(start, i));
  // ticked: days 1-6, 8, 9. Day 7 is recovery and open to skip.
  assert.equal(streakAt(st(start, done), addDays(start, 8)), 8, 'recovery gap does not break');
  // day 3 missed breaks everything before it
  const broken = [0, 1, 3, 4, 5].map((i) => addDays(start, i));
  // ticked: 1, 2, 4, 5, 6. Day 3 is a missed training day, so the run from day 6 stops at 4.
  assert.equal(streakAt(st(start, broken), addDays(start, 5)), 3);
});

test('the streak is zero before the challenge starts and never counts days before the start', () => {
  assert.equal(streakAt(EMPTY_STATE, '2026-12-15'), 0);
  assert.equal(streakAt(st('2026-12-20', ['2026-12-15']), '2026-12-20'), 0);
});

const EMPTY_STATE: ChallengeState = { start: null, done: [] };

test('ticks only on a day inside the challenge', () => {
  const start = '2026-12-15';
  assert.equal(canTick(EMPTY_STATE, '2026-12-15'), false, 'not started');
  assert.equal(canTick(st(start), '2026-12-14'), false, 'before the start');
  assert.equal(canTick(st(start), '2026-12-15'), true);
  assert.equal(canTick(st(start), addDays(start, LENGTH - 1)), true, 'last day');
  assert.equal(canTick(st(start), addDays(start, LENGTH)), false, 'after the last day');
  const ignored = toggleDay(st(start), '2027-02-01');
  assert.deepEqual(ignored.done, []);
});

test('toggleDay ticks and unticks, keeping the list sorted', () => {
  const start = '2026-12-15';
  const one = toggleDay(st(start), '2026-12-16');
  const two = toggleDay(one, '2026-12-15');
  assert.deepEqual(two.done, ['2026-12-15', '2026-12-16']);
  const back = toggleDay(two, '2026-12-16');
  assert.deepEqual(back.done, ['2026-12-15']);
  assert.deepEqual(toggleDay(EMPTY_STATE, '2026-12-15'), EMPTY_STATE, 'no start means no ticks');
});

test('parseState drops junk instead of trusting it', () => {
  assert.deepEqual(parseState(null), { start: null, done: [] });
  assert.deepEqual(parseState('oops'), { start: null, done: [] });
  assert.deepEqual(parseState({ start: '2026-02-31', done: ['2026-02-01'] }), { start: null, done: [] });
  const cleaned = parseState({
    start: '2026-12-15',
    done: ['2026-12-16', '2026-12-16', '2026-11-30', '2027-02-14', 'nope', 42, '2026-12-15'],
  });
  assert.equal(cleaned.start, '2026-12-15');
  assert.deepEqual(cleaned.done, ['2026-12-15', '2026-12-16'], 'duplicates, out-of-range and junk removed');
});

test('startOn begins with nothing ticked', () => {
  assert.deepEqual(startOn('2026-12-15'), { start: '2026-12-15', done: [] });
});
