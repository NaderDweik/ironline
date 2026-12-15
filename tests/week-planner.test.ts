import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planWeek, type Slot, type Discipline, type Goal } from '../src/features/week-planner/logic';
import { schedule, classDiscipline } from '../src/site/content';

// Two classes per day on every day 0 to 5, one of each discipline on a rotation.
const DISC: Discipline[] = ['strength', 'hiit', 'spin', 'boxing', 'mobility'];
const week: Slot[] = [0, 1, 2, 3, 4, 5].flatMap((day) =>
  [0, 1].map((i) => ({
    id: `d${day}-${i}`,
    day,
    time: i === 0 ? '07:00' : '18:00',
    dur: 60,
    discipline: DISC[(day + i * 2) % DISC.length],
  })),
);

test('plans exactly the requested number of days, one class each', () => {
  for (let days = 1; days <= 6; days++) {
    const plan = planWeek(week, 'strength', days);
    assert.ok(plan);
    assert.equal(plan.picks.length, days);
    assert.equal(plan.missing, 0);
    assert.equal(new Set(plan.picks.map((p) => p.day)).size, days, 'no two classes on one day');
  }
});

test('picks come back in day order', () => {
  const plan = planWeek(week, 'conditioning', 5);
  assert.ok(plan);
  const days = plan.picks.map((p) => p.day);
  assert.deepEqual(days, [...days].sort((a, b) => a - b));
});

test('the goal shapes the mix: the favoured discipline wins most of the picks', () => {
  const count = (goal: Goal, d: Discipline) =>
    planWeek(week, goal, 4)!.picks.filter((p) => p.slot.discipline === d).length;
  assert.ok(count('conditioning', 'hiit') >= count('conditioning', 'strength'));
  assert.ok(count('strength', 'strength') >= count('strength', 'hiit'));
  assert.ok(count('mobility', 'mobility') >= count('mobility', 'boxing'));
});

test('training days are spread out when there is room', () => {
  const plan = planWeek(week, 'strength', 3);
  assert.ok(plan);
  const days = plan.picks.map((p) => p.day);
  for (let i = 1; i < days.length; i++) {
    assert.ok(days[i] - days[i - 1] >= 2, `days ${days.join(',')} should not be back to back`);
  }
});

test('day counts outside 1 to 6 are refused', () => {
  assert.equal(planWeek(week, 'strength', 0), null);
  assert.equal(planWeek(week, 'strength', 7), null);
  assert.equal(planWeek(week, 'strength', 2.5), null);
  assert.equal(planWeek(week, 'strength', NaN), null);
});

test('an unknown goal is refused', () => {
  assert.equal(planWeek(week, 'mystery' as Goal, 3), null);
});

test('missing days are reported when the timetable runs out', () => {
  const onlyTwoDays = week.filter((s) => s.day <= 1);
  const plan = planWeek(onlyTwoDays, 'strength', 4);
  assert.ok(plan);
  assert.equal(plan.picks.length, 2);
  assert.equal(plan.missing, 2);
  const none = planWeek([], 'strength', 3);
  assert.deepEqual(none, { picks: [], missing: 3 });
});

test('planning is deterministic for the same input', () => {
  assert.deepEqual(planWeek(week, 'mobility', 4), planWeek(week, 'mobility', 4));
});

test('the real timetable can fill a six day week for every goal', () => {
  const real: Slot[] = schedule.map((s) => ({
    id: s.id,
    day: s.day,
    time: s.time,
    dur: s.dur,
    discipline: classDiscipline[s.cls],
  }));
  for (const goal of ['strength', 'conditioning', 'mobility'] as Goal[]) {
    const plan = planWeek(real, goal, 6);
    assert.ok(plan);
    assert.equal(plan.missing, 0, goal);
  }
});
