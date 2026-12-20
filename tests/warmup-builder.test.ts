import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWarmup,
  totalSeconds,
  positionAt,
  DISCIPLINES,
  AREAS,
  EXERCISES,
  type Discipline,
  type Area,
} from '../src/features/warmup-builder/logic';

test('every class starts with a general move and then has class moves', () => {
  for (const d of DISCIPLINES) {
    const steps = buildWarmup(d, [], false);
    assert.ok(steps);
    assert.equal(steps[0].phase, 'general', d);
    assert.ok(steps.some((s) => s.phase === 'specific'), `${d} has a class move`);
  }
});

test('a mobility class starts with a walk, a lifting class with a bike', () => {
  assert.equal(buildWarmup('mobility', [], false)![0].id, 'walk');
  assert.equal(buildWarmup('strength', [], false)![0].id, 'bike');
});

test('each sore area gets one move that is meant for that area', () => {
  const steps = buildWarmup('strength', ['shoulders', 'wrists'], true)!;
  const areaSteps = steps.filter((s) => s.phase === 'area');
  assert.deepEqual(areaSteps.map((s) => s.area), ['shoulders', 'wrists']);
  for (const s of areaSteps) {
    const ex = EXERCISES.find((e) => e.id === s.id)!;
    assert.ok(ex.areas?.includes(s.area as Area));
  }
});

test('no sore areas means no area steps', () => {
  assert.ok(buildWarmup('boxing', [], true)!.every((s) => s.phase !== 'area'));
});

test('unknown areas are ignored and repeated areas count once', () => {
  const steps = buildWarmup('spin', ['knees', 'knees', 'elbows', 42, null], true)!;
  const areaSteps = steps.filter((s) => s.phase === 'area');
  assert.equal(areaSteps.length, 1);
  assert.equal(areaSteps[0].area, 'knees');
});

test('a move that covers two areas is not repeated', () => {
  // glute-bridge covers back and hips; it should appear once even when both are sore
  const steps = buildWarmup('mobility', ['back', 'hips'], true)!;
  const ids = steps.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('the short version stays near five minutes and keeps to two area moves', () => {
  const steps = buildWarmup('hiit', AREAS as unknown as Area[], false)!;
  assert.ok(steps.filter((s) => s.phase === 'area').length <= 2);
  assert.equal(steps.filter((s) => s.phase === 'specific').length, 1);
  assert.ok(!steps.some((s) => s.phase === 'finish'));
  const minutes = totalSeconds(steps) / 60;
  assert.ok(minutes >= 4 && minutes <= 6, `short is ${minutes.toFixed(1)} min`);
});

test('the full version has every class move and the build-up rounds, about ten minutes with all areas', () => {
  const steps = buildWarmup('strength', AREAS as unknown as Area[], true)!;
  assert.equal(steps[steps.length - 1].phase, 'finish');
  assert.equal(steps.filter((s) => s.phase === 'specific').length, 2);
  const minutes = totalSeconds(steps) / 60;
  assert.ok(minutes >= 7 && minutes <= 11, `full is ${minutes.toFixed(1)} min`);
});

test('an unknown class gives no warm-up', () => {
  assert.equal(buildWarmup('yoga' as Discipline, [], true), null);
});

test('every class has a class move and every area has a move in the library', () => {
  for (const d of DISCIPLINES) {
    assert.ok(EXERCISES.some((e) => e.phase === 'specific' && e.disciplines?.includes(d)), d);
  }
  for (const a of AREAS) {
    assert.ok(EXERCISES.some((e) => e.phase === 'area' && e.areas?.includes(a)), a);
  }
});

test('every step runs for a positive number of seconds', () => {
  for (const d of DISCIPLINES) {
    for (const s of buildWarmup(d, AREAS as unknown as Area[], true)!) {
      assert.ok(s.seconds > 0);
    }
  }
});

test('the countdown moves to the next step at each boundary and reports done at the end', () => {
  const steps = [
    { id: 'a', phase: 'general' as const, seconds: 60 },
    { id: 'b', phase: 'specific' as const, seconds: 30 },
  ];
  assert.deepEqual(positionAt(steps, 0), { index: 0, left: 60, done: false });
  assert.equal(positionAt(steps, 59.5).index, 0);
  assert.equal(positionAt(steps, 60).index, 1);
  assert.equal(positionAt(steps, 60).left, 30);
  assert.deepEqual(positionAt(steps, 90), { index: 1, left: 0, done: true });
  assert.equal(positionAt(steps, -4).index, 0);
});
