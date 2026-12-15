import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, dayKey, jod, monthCells, parseDay, periodOf, rule, upgradeFils } from '../src/features/membership-rules/logic';

const d = (s: string) => parseDay(s)!;

test('only real calendar days are accepted', () => {
  assert.equal(parseDay('2026-02-30'), null, 'no 30 February');
  assert.equal(parseDay('2026-13-01'), null);
  assert.equal(parseDay('2026-1-05'), null);
  assert.equal(parseDay('05/01/2026'), null);
  assert.equal(dayKey(d('2028-02-29')), '2028-02-29', 'leap day exists');
});

test('a monthly period on the 31st renews on the last day of a short month', () => {
  assert.equal(dayKey(addMonths(d('2026-01-31'), 1)), '2026-02-28');
  assert.equal(dayKey(addMonths(d('2028-01-31'), 1)), '2028-02-29');
  assert.equal(dayKey(addMonths(d('2026-11-15'), 3)), '2027-02-15', 'wraps the year');
});

test('a six-month period is 6 months long in days', () => {
  const p = periodOf(d('2026-01-10'), 'six');
  assert.equal(dayKey(p.end), '2026-07-10');
  assert.equal(p.days, 181);
});

test('upgrade costs the monthly difference shared by the days left, in fils', () => {
  // monthly: unlimited 55 minus core 35 is 20 JOD a month. March has 31 days; 21 March leaves 11: 20 * 11/31
  const p = periodOf(d('2026-03-01'), 'monthly');
  assert.equal(upgradeFils('core', 'unlimited', 'monthly', p, d('2026-03-21')), 7097);
  assert.equal(upgradeFils('core', 'unlimited', 'monthly', p, d('2026-03-01')), 20000, 'the whole month on day one');
  assert.equal(upgradeFils('core', 'unlimited', 'monthly', p, d('2026-03-31')), 645, 'one day left: 20 / 31');
});

test('a six-month upgrade charges the difference for six months, shared by days left', () => {
  // six: unlimited 47 minus core 30 is 17 a month, 102 for the period. Half the period left is 51 JOD.
  const p = periodOf(d('2026-01-01'), 'six');
  const halfway = d('2026-04-02');
  assert.equal(upgradeFils('core', 'unlimited', 'six', p, halfway), Math.round((17000 * 6 * (p.days - 91)) / p.days));
});

test('upgrade only goes up, and the request must fit inside the paid period', () => {
  const base = { plan: 'unlimited' as const, billing: 'monthly' as const, start: '2026-03-01', on: '2026-03-10' };
  assert.deepEqual(rule({ ...base, action: 'upgrade', to: 'core' }), { ok: false, why: 'plan' });
  assert.deepEqual(rule({ ...base, action: 'upgrade', to: 'unlimited' }), { ok: false, why: 'plan' });
  assert.equal(rule({ ...base, action: 'upgrade', to: 'coached' }).ok, true);
  assert.deepEqual(rule({ ...base, on: '2026-04-01', action: 'upgrade', to: 'coached' }), { ok: false, why: 'on' }, 'the day the next payment falls due is outside');
  assert.deepEqual(rule({ ...base, on: '2026-02-28', action: 'cancel' }), { ok: false, why: 'on' });
});

test('freeze is 1 to 30 days, moves the renewal by the days frozen and costs nothing', () => {
  const base = { plan: 'core' as const, billing: 'monthly' as const, start: '2026-03-01', on: '2026-03-10', action: 'freeze' as const };
  const ok = rule({ ...base, days: 14 });
  assert.ok(ok.ok);
  if (ok.ok && ok.action === 'freeze') {
    assert.equal(dayKey(ok.last), '2026-03-23');
    assert.equal(dayKey(ok.renewal), '2026-04-15');
  }
  assert.deepEqual(rule({ ...base, days: 0 }), { ok: false, why: 'days' });
  assert.deepEqual(rule({ ...base, days: 31 }), { ok: false, why: 'days' });
  assert.deepEqual(rule({ ...base, days: 2.5 }), { ok: false, why: 'days' });
  assert.equal(rule({ ...base, days: 30 }).ok, true);
});

test('cancel ends access on the last day of the paid period', () => {
  const r = rule({ plan: 'core', billing: 'yearly', start: '2026-01-01', on: '2026-05-05', action: 'cancel' });
  assert.ok(r.ok && r.action === 'cancel');
  if (r.ok && r.action === 'cancel') assert.equal(dayKey(r.lastDay), '2026-12-31');
});

test('a bad start date is reported before anything else', () => {
  assert.deepEqual(rule({ plan: 'core', billing: 'monthly', start: 'soon', on: '2026-03-10', action: 'cancel' }), { ok: false, why: 'start' });
});

test('money prints with three decimals, as JOD does', () => {
  assert.equal(jod(20000), '20.000');
  assert.equal(jod(667), '0.667');
});

test('a month view starts on the right weekday and has every day once', () => {
  // 1 March 2026 is a Sunday
  const cells = monthCells(2026, 2);
  assert.equal(cells[0]?.getDate(), 1);
  assert.equal(cells.filter(Boolean).length, 31);
  assert.equal(cells.length % 7, 0);
  // 1 February 2026 is a Sunday, so no leading blanks
  assert.equal(monthCells(2026, 1)[0]?.getDate(), 1);
  // 1 May 2026 is a Friday: five blanks first
  assert.equal(monthCells(2026, 4).slice(0, 5).every((c) => c === null), true);
});
