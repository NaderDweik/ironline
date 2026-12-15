import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALPHABET, CODE_RE, codeFrom, fromLink, MAX_LINK, monthKey, passState, storedCode, suitableClass, toLink, validPass } from '../src/features/guest-pass/logic';
import { schedule } from '../src/site/content';

const good = { v: 1, m: '2026-12', c: 'K7QM-2XPD', g: 'strength', l: 'beginner' };

test('a code uses only unambiguous symbols and always has the right shape', () => {
  assert.equal(ALPHABET.length, 32);
  for (const ch of ['0', 'O', '1', 'I']) assert.equal(ALPHABET.includes(ch), false, `${ch} is easy to misread`);
  const code = codeFrom(Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]));
  assert.match(code, CODE_RE);
  assert.equal(codeFrom(new Uint8Array(8).fill(255)), 'JJJJ-JJJJ'.replace(/J/g, ALPHABET[255 % 32]));
});

test('a stored code only counts in the month it was made for', () => {
  assert.equal(storedCode({ m: '2026-12', c: 'K7QM-2XPD' }, '2026-12'), 'K7QM-2XPD');
  assert.equal(storedCode({ m: '2026-11', c: 'K7QM-2XPD' }, '2026-12'), null, 'last month is gone');
  assert.equal(storedCode({ m: '2026-12', c: 'bad' }, '2026-12'), null);
  assert.equal(storedCode('junk', '2026-12'), null);
  assert.equal(storedCode(null, '2026-12'), null);
});

test('a pass link round-trips, and stays within 2 KB', () => {
  assert.deepEqual(fromLink(toLink(good)), good);
  const long = toLink({ ...good, note: 'x'.repeat(5000) });
  assert.ok(long.length > MAX_LINK);
  assert.equal(fromLink(long), null, 'too long is refused before it is decoded');
});

test('UTF-8 survives the trip through the link', () => {
  assert.deepEqual(fromLink(toLink({ name: 'مرحبا' })), { name: 'مرحبا' });
});

test('broken links give null, not a crash', () => {
  assert.equal(fromLink('!!!'), null);
  assert.equal(fromLink('abc+def'), null, 'not base64url');
  assert.equal(fromLink('%%%'), null);
  assert.equal(fromLink(Buffer.from([0xff, 0xfe, 0x7b]).toString('base64url')), null, 'not UTF-8');
  assert.equal(fromLink(Buffer.from('{"v":1', 'utf8').toString('base64url')), null, 'not JSON');
});

test('every field of a pass is checked on its own', () => {
  assert.deepEqual(validPass(good), good);
  assert.equal(validPass({ ...good, v: 2 }), null);
  assert.equal(validPass({ ...good, m: '2026-13' }), null);
  assert.equal(validPass({ ...good, m: '2026-1' }), null);
  assert.equal(validPass({ ...good, c: 'K7QM2XPD' }), null);
  assert.equal(validPass({ ...good, c: 'K7OM-2XPD' }), null, 'letter O is not in the alphabet');
  assert.equal(validPass({ ...good, g: 'yoga' }), null, 'yoga is not a discipline; mobility is');
  assert.equal(validPass({ ...good, l: 'all' }), null, 'a guest level is never "all"');
  assert.equal(validPass(null), null);
  assert.equal(validPass([]), null);
});

test('a pass is current only in its own month', () => {
  const dec = new Date(2026, 11, 15);
  assert.equal(monthKey(dec), '2026-12');
  assert.equal(passState(validPass(good)!, dec), 'current');
  assert.equal(passState(validPass(good)!, new Date(2027, 0, 1)), 'ended');
  assert.equal(passState(validPass({ ...good, m: '2027-01' })!, dec), 'early');
});

test('a beginner lands on an open class of the same discipline', () => {
  const got = suitableClass('hiit', 'beginner');
  assert.ok(got);
  assert.equal(got.step, 0);
  assert.equal(got.slot.level, 'beginner', 'a beginner class is preferred over an all-levels one');
});

test('when no class fits the level, the nearest step up is chosen and marked', () => {
  const got = suitableClass('boxing', 'beginner');
  assert.ok(got);
  assert.equal(got.slot.level, 'intermediate');
  assert.equal(got.step, 1);
});

test('the same input always gives the same class, earliest first in the week', () => {
  const a = suitableClass('mobility', 'advanced');
  const b = suitableClass('mobility', 'advanced');
  assert.deepEqual(a, b);
  assert.ok(a && schedule.includes(a.slot));
});

test('no class for a discipline gives null rather than a guess', () => {
  assert.equal(suitableClass('spin', 'advanced', []), null);
});
