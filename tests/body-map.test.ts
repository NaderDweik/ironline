import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MUSCLES, MUSCLE_CLASSES, MUSCLE_EXERCISES, MUSCLE_SIDES, classesFor, isMuscle, sideFor, unknownClassKeys } from '../src/features/body-map/logic';
import { strings } from '../src/features/body-map/strings';
import { schedule, type ClassSlot } from '../src/site/content';

test('every muscle has classes, exercises, sides and copy in both languages', () => {
  for (const m of MUSCLES) {
    assert.ok(MUSCLE_CLASSES[m].length >= 2, `${m} has classes`);
    assert.ok(MUSCLE_EXERCISES[m].length >= 2, `${m} has exercises`);
    assert.ok(MUSCLE_SIDES[m].length >= 1, `${m} shows on a side`);
    assert.ok(strings.en.muscles[m] && strings.ar.muscles[m], `${m} has a name`);
    for (const id of MUSCLE_EXERCISES[m]) {
      assert.ok((strings.en.exercises as Record<string, string>)[id], `en text for ${id}`);
      assert.ok((strings.ar.exercises as Record<string, string>)[id], `ar text for ${id}`);
    }
  }
});

test('class keys in the map are real timetable classes', () => {
  assert.deepEqual(unknownClassKeys(), []);
});

test('every muscle is trained by at least one class on the timetable', () => {
  for (const m of MUSCLES) assert.ok(classesFor(m).length > 0, `${m} has a timetable class`);
});

test('classesFor sorts by day from Saturday, then by start time', () => {
  const slots: ClassSlot[] = [
    { ...schedule[0], id: 'a', day: 4, time: '07:00', cls: 'barbell' },
    { ...schedule[0], id: 'b', day: 0, time: '18:30', cls: 'barbell' },
    { ...schedule[0], id: 'c', day: 0, time: '07:15', cls: 'powerHour' },
    { ...schedule[0], id: 'd', day: 0, time: '07:15', cls: 'yoga' },
  ];
  const got = classesFor('back', slots).map((s) => s.id);
  assert.deepEqual(got, ['c', 'd', 'b', 'a']);
});

test('classesFor ignores classes that do not work the muscle', () => {
  const slots: ClassSlot[] = [{ ...schedule[0], cls: 'pads' }];
  assert.deepEqual(classesFor('quads', slots), []);
});

test('isMuscle accepts only known muscles, not object keys or junk', () => {
  assert.equal(isMuscle('chest'), true);
  assert.equal(isMuscle('toString'), false);
  assert.equal(isMuscle('__proto__'), false);
  assert.equal(isMuscle(''), false);
  assert.equal(isMuscle(undefined), false);
});

test('side follows the muscle: keep the current side when it shows there', () => {
  assert.equal(sideFor('shoulders', 'back'), 'back');
  assert.equal(sideFor('chest', 'back'), 'front', 'chest only shows on the front');
  assert.equal(sideFor('hamstrings', 'front'), 'back', 'hamstrings only show on the back');
});
