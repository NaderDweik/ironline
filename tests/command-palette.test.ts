import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, search, type Entry } from '../src/features/command-palette/logic';

const entries: Entry[] = [
  { kind: 'page', label: 'Classes', detail: '', href: '#/classes' },
  { kind: 'page', label: 'Lift log', detail: '', href: '#/lift-log' },
  { kind: 'class', label: 'Barbell Foundations', detail: 'Strength', href: '#/classes?d=strength' },
  { kind: 'class', label: 'Strength Lab', detail: 'Strength', href: '#/classes?d=strength' },
  { kind: 'class', label: 'Engine Room', detail: 'HIIT', href: '#/classes?d=hiit' },
  { kind: 'coach', label: 'Laith Qasem', detail: 'Head coach · Strength', href: '#/coaches' },
  { kind: 'coach', label: 'Dana Mansour', detail: 'Conditioning & Spin', href: '#/coaches' },
  { kind: 'page', label: 'الحصص', detail: '', href: '#/classes' },
  { kind: 'page', label: 'إعداد الإحماء', detail: '', href: '#/warm-up' },
  { kind: 'page', label: 'تجربة مجانية', detail: '', href: '#/join' },
  { kind: 'coach', label: 'أحمد الحصني', detail: 'مدرب قوة', href: '#/coaches' },
];
const labels = (xs: Entry[]) => xs.map((x) => x.label);

test('normalize folds case and Latin accents', () => {
  assert.equal(normalize('  CAFÉ   Latte '), 'cafe latte');
});

test('normalize treats Arabic spellings and marks as the same text', () => {
  assert.equal(normalize('أحمد'), normalize('احمد'), 'alef forms');
  assert.equal(normalize('حصة'), normalize('حصه'), 'taa marbuta and haa');
  assert.equal(normalize('حِصّة'), normalize('حصه'), 'harakat and shadda');
  assert.equal(normalize('مُدرّب'), normalize('مدرب'));
  assert.equal(normalize('مــدرب'), normalize('مدرب'), 'tatweel');
  assert.equal(normalize('على'), normalize('علي'), 'alef maksura and yaa');
});

test('a long query is cut short', () => {
  assert.equal(normalize('a'.repeat(500)).length, 80);
});

test('an empty query shows the first entries, so the page list comes first', () => {
  assert.deepEqual(labels(search('', entries, 3)), ['Classes', 'Lift log', 'Barbell Foundations']);
  assert.deepEqual(labels(search('   ', entries, 2)), ['Classes', 'Lift log']);
});

test('a label that starts with the query ranks above one that only contains it', () => {
  const got = labels(search('strength', entries));
  assert.equal(got[0], 'Strength Lab', 'a label starting with the query comes first');
  assert.ok(got.includes('Barbell Foundations'), 'a discipline in the detail still matches');
});

test('a match on the detail text finds the classes and coaches of a discipline', () => {
  assert.deepEqual(labels(search('hiit', entries)), ['Engine Room']);
  assert.deepEqual(labels(search('spin', entries)), ['Dana Mansour']);
});

test('every word must match somewhere', () => {
  assert.deepEqual(labels(search('laith strength', entries)), ['Laith Qasem']);
  assert.deepEqual(labels(search('laith dana', entries)), []);
});

test('Arabic queries match Arabic text whatever its spelling', () => {
  assert.deepEqual(labels(search('احمد', entries)), ['أحمد الحصني']);
  assert.deepEqual(labels(search('الإحماء', entries)), ['إعداد الإحماء']);
  assert.deepEqual(labels(search('تجربه', entries)), ['تجربة مجانية'], 'taa marbuta matches haa');
});

test('no match gives an empty list, and odd input never throws', () => {
  assert.deepEqual(search('zzz', entries), []);
  for (const junk of ['(', '.*', '[', '<script>alert(1)</script>', '\\', '"quoted"', '\u0000']) {
    assert.doesNotThrow(() => search(junk, entries));
  }
  assert.deepEqual(search('(', entries), [], 'brackets are plain text, not a pattern');
});

test('results are capped', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ kind: 'page' as const, label: `Page ${i}`, detail: '', href: '#/' }));
  assert.equal(search('page', many).length, 8);
  assert.equal(search('page', many, 3).length, 3);
});
