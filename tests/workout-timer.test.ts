import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, positionAt, cuesBetween, totalSeconds, type Settings } from '../src/features/workout-timer/logic';

const emom = (rounds: number, intervalSec: number): Settings => ({ mode: 'emom', rounds, intervalSec, minutes: 1 });

test('EMOM makes one work segment per interval, numbered by round', () => {
  const s = buildSchedule(emom(3, 60));
  assert.ok(s);
  assert.deepEqual(s.map((x) => x.round), [1, 2, 3]);
  assert.ok(s.every((x) => x.kind === 'work' && x.seconds === 60 && x.rounds === 3));
  assert.equal(totalSeconds(s), 180);
});

test('Tabata is 8 rounds of 20 s work and 10 s rest, with no rest after the last round', () => {
  const s = buildSchedule({ mode: 'amrap', rounds: 1, intervalSec: 60, minutes: 1 });
  assert.ok(s);
  const tab = buildSchedule({ mode: 'tabata', rounds: 8, intervalSec: 60, minutes: 1 });
  assert.ok(tab);
  assert.equal(tab.filter((x) => x.kind === 'work').length, 8);
  assert.equal(tab.filter((x) => x.kind === 'rest').length, 7);
  assert.equal(tab[0].kind, 'work');
  assert.equal(tab[tab.length - 1].kind, 'work');
  assert.equal(totalSeconds(tab), 8 * 20 + 7 * 10);
  assert.equal(tab[tab.length - 1].round, 8);
  assert.ok(s);
});

test('AMRAP is one work block for the whole time cap', () => {
  const s = buildSchedule({ mode: 'amrap', rounds: 1, intervalSec: 60, minutes: 5 });
  assert.deepEqual(s, [{ kind: 'work', seconds: 300, round: 1, rounds: 1 }]);
});

test('settings outside their limits are refused', () => {
  assert.equal(buildSchedule(emom(0, 60)), null);
  assert.equal(buildSchedule(emom(61, 60)), null);
  assert.equal(buildSchedule(emom(3, 10)), null);
  assert.equal(buildSchedule(emom(3, 601)), null);
  assert.equal(buildSchedule(emom(2.5, 60)), null);
  assert.equal(buildSchedule({ mode: 'amrap', rounds: 1, intervalSec: 60, minutes: 0 }), null);
  assert.equal(buildSchedule({ mode: 'amrap', rounds: 1, intervalSec: 60, minutes: NaN }), null);
});

test('position moves to the next segment exactly at its boundary', () => {
  const s = buildSchedule(emom(2, 60))!;
  assert.deepEqual(positionAt(s, 0), { index: 0, left: 60, totalLeft: 120, done: false });
  assert.equal(positionAt(s, 59.5).index, 0);
  assert.equal(positionAt(s, 59.5).left, 0.5);
  assert.equal(positionAt(s, 60).index, 1);
  assert.equal(positionAt(s, 60).left, 60);
});

test('negative time counts as the start and the end reports done', () => {
  const s = buildSchedule(emom(2, 60))!;
  assert.equal(positionAt(s, -5).index, 0);
  assert.equal(positionAt(s, -5).done, false);
  const end = positionAt(s, 120);
  assert.equal(end.done, true);
  assert.equal(end.totalLeft, 0);
  assert.equal(positionAt(s, 9999).done, true);
});

test('cues fire once each across consecutive windows', () => {
  const s = buildSchedule(emom(3, 60))!;
  const all = [];
  for (let t = 0; t < 185; t += 0.5) all.push(...cuesBetween(s, t, t + 0.5));
  const times = all.map((c) => `${c.at}:${c.kind}`);
  assert.equal(new Set(times).size, times.length, 'no duplicates');
  assert.deepEqual(
    all.filter((c) => c.kind === 'change').map((c) => c.at),
    [60, 120],
  );
  assert.deepEqual(
    all.filter((c) => c.kind === 'tick').map((c) => c.at),
    [57, 58, 59, 117, 118, 119, 177, 178, 179],
  );
  assert.deepEqual(all.filter((c) => c.kind === 'done').map((c) => c.at), [180]);
});

test('a window that starts after a tick gives no repeat of it', () => {
  const s = buildSchedule(emom(1, 60))!;
  assert.deepEqual(cuesBetween(s, 59, 59.9), []);
  assert.deepEqual(cuesBetween(s, 58, 59).map((c) => c.at), [59]);
  assert.deepEqual(cuesBetween(s, 60, 90), []);
});

test('Tabata cues include ticks for the 10 s rest', () => {
  const s = buildSchedule({ mode: 'tabata', rounds: 8, intervalSec: 60, minutes: 1 })!;
  const cues = cuesBetween(s, 0, 30);
  assert.deepEqual(cues.filter((c) => c.kind === 'tick').map((c) => c.at), [17, 18, 19, 27, 28, 29]);
  assert.deepEqual(cues.filter((c) => c.kind !== 'tick').map((c) => c.at), [20, 30]);
});
