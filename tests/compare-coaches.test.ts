import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileCoaches, rankCoaches, GOAL_DISCIPLINES, type CoachProfile } from '../src/features/compare-coaches/logic';
import { schedule, type ClassSlot } from '../src/site/content';

const profiles = profileCoaches();
const byId = (id: string) => {
  const p = profiles.find((x) => x.id === id);
  assert.ok(p, `profile for ${id}`);
  return p;
};
const order = (ranked: ReturnType<typeof rankCoaches>) => (ranked ?? []).map((r) => r.id);

test('profiles come from the real timetable', () => {
  assert.equal(profiles.length, 4);
  assert.deepEqual(byId('laith').disciplines, ['strength']);
  assert.deepEqual(byId('omar').disciplines, ['boxing']);
  assert.ok(byId('dana').disciplines.includes('hiit'));
  assert.ok(byId('dana').disciplines.includes('spin'));
  assert.ok(byId('sara').disciplines.includes('mobility'));
  // Omar's classes are all at 17:30 or later, so he has no morning or midday class.
  assert.deepEqual(byId('omar').times, ['evening']);
});

test('a profile follows the schedule it is given', () => {
  const only: ClassSlot = { ...schedule[0], coach: 'omar', cls: 'yoga', time: '06:30' };
  const [omar] = profileCoaches([only]).filter((p) => p.id === 'omar');
  assert.deepEqual(omar.disciplines, ['mobility']);
  assert.deepEqual(omar.times, ['morning']);
});

test('no valid goal gives no ranking, so the page can ask for one', () => {
  assert.equal(rankCoaches({}, profiles), null);
  assert.equal(rankCoaches({ goal: 'cardio' }, profiles), null);
  assert.equal(rankCoaches({ goal: '' }, profiles), null);
  assert.equal(rankCoaches({ goal: 'constructor' }, profiles), null, 'prototype keys are not goals');
});

test('every coach is returned, even with no match', () => {
  const ranked = rankCoaches({ goal: 'strength' }, profiles) ?? [];
  assert.equal(ranked.length, 4);
  assert.deepEqual(new Set(ranked.map((r) => r.id)), new Set(['laith', 'dana', 'omar', 'sara']));
  const none = ranked.find((r) => r.id === 'omar');
  assert.equal(none?.score, 0);
  assert.deepEqual(none?.reasons, []);
});

test('the goal decides the top coach', () => {
  assert.deepEqual(order(rankCoaches({ goal: 'strength' }, profiles)).slice(0, 1), ['laith']);
  assert.deepEqual(order(rankCoaches({ goal: 'boxing' }, profiles)).slice(0, 1), ['omar']);
  assert.deepEqual(order(rankCoaches({ goal: 'mobility' }, profiles)).slice(0, 1), ['sara']);
});

test('conditioning matches both HIIT and spin coaches', () => {
  const ranked = rankCoaches({ goal: 'conditioning' }, profiles) ?? [];
  const matched = ranked.filter((r) => r.reasons.includes('goal')).map((r) => r.id).sort();
  assert.deepEqual(matched, ['dana', 'sara']);
  assert.deepEqual(GOAL_DISCIPLINES.conditioning, ['hiit', 'spin']);
});

test('a style breaks a tie between coaches who match the goal', () => {
  const plain = order(rankCoaches({ goal: 'conditioning' }, profiles));
  const intense = order(rankCoaches({ goal: 'conditioning', style: 'intensity' }, profiles));
  assert.equal(plain[0], 'dana', 'ties keep profile order');
  assert.equal(intense[0], 'dana');
  const gentle = order(rankCoaches({ goal: 'conditioning', style: 'gentle' }, profiles));
  assert.equal(gentle[0], 'sara', 'gentle style and a spin class beat the rest');
});

test('scores add up: goal 4, style 3, time 2', () => {
  const ranked = rankCoaches({ goal: 'strength', style: 'technique', time: 'morning' }, profiles) ?? [];
  const score = (id: string) => ranked.find((r) => r.id === id)?.score;
  assert.equal(score('laith'), 9);
  assert.equal(score('sara'), 5);
  assert.equal(score('omar'), 3);
  assert.equal(score('dana'), 2);
  assert.deepEqual(order(ranked), ['laith', 'sara', 'omar', 'dana']);
});

test('time only counts when the coach teaches at that time', () => {
  const ranked = rankCoaches({ goal: 'boxing', time: 'morning' }, profiles) ?? [];
  const omar = ranked.find((r) => r.id === 'omar');
  assert.ok(omar);
  assert.ok(!omar.reasons.includes('time'));
  const evening = rankCoaches({ goal: 'boxing', time: 'evening' }, profiles) ?? [];
  assert.ok(evening.find((r) => r.id === 'omar')?.reasons.includes('time'));
});

test('unknown style or time values are ignored, not errors', () => {
  const plain = rankCoaches({ goal: 'strength' }, profiles);
  const junk = rankCoaches({ goal: 'strength', style: 'loud', time: 'midnight' }, profiles);
  assert.deepEqual(junk, plain);
  const empty = rankCoaches({ goal: 'strength', style: '', time: '' }, profiles);
  assert.deepEqual(empty, plain);
});

test('equal scores keep the profile order, so the list does not shuffle', () => {
  const fake: CoachProfile[] = [
    { id: 'sara', disciplines: ['strength'], times: [], styles: [] },
    { id: 'laith', disciplines: ['strength'], times: [], styles: [] },
  ];
  assert.deepEqual(order(rankCoaches({ goal: 'strength' }, fake)), ['sara', 'laith']);
});
