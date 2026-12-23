import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AMMAN_OFFSET_HOURS, ammanNow, buildCalendar, escapeText, foldLine, nextOccurrence, parseBookings, stampOf, utcStamp, weekIndex,
  type CalendarEvent,
} from '../src/features/class-calendar/logic';
import { schedule, type ClassSlot } from '../src/site/content';

const slot = (over: Partial<ClassSlot>): ClassSlot => ({ ...schedule[0], ...over });
// Tuesday 15 December 2026, in Amman
const TUE = '2026-12-15';

test('Amman offset is UTC+3', () => {
  assert.equal(AMMAN_OFFSET_HOURS, 3);
  // 22:30 UTC on Monday is 01:30 on Tuesday in Amman
  const now = ammanNow(new Date(Date.UTC(2026, 11, 14, 22, 30)));
  assert.deepEqual(now, { key: TUE, minutes: 90 });
});

test('weekIndex maps calendar days to the timetable, Saturday first', () => {
  assert.equal(weekIndex('2026-12-19'), 0, 'Saturday');
  assert.equal(weekIndex('2026-12-20'), 1, 'Sunday');
  assert.equal(weekIndex(TUE), 3, 'Tuesday');
  assert.equal(weekIndex('2026-12-25'), 6, 'Friday');
});

test('a class later today is today, a class already started moves to next week', () => {
  const tue7 = slot({ day: 3, time: '07:00' });
  assert.equal(nextOccurrence(tue7, { key: TUE, minutes: 6 * 60 }), TUE);
  assert.equal(nextOccurrence(tue7, { key: TUE, minutes: 7 * 60 }), '2026-12-22', 'starting now counts as started');
  assert.equal(nextOccurrence(tue7, { key: TUE, minutes: 10 * 60 }), '2026-12-22');
});

test('next occurrence wraps the week correctly', () => {
  assert.equal(nextOccurrence(slot({ day: 0, time: '07:00' }), { key: TUE, minutes: 0 }), '2026-12-19', 'Saturday is four days on');
  assert.equal(nextOccurrence(slot({ day: 2, time: '07:00' }), { key: TUE, minutes: 0 }), '2026-12-21', 'Monday is six days on');
  assert.equal(nextOccurrence(slot({ day: 5, time: '20:00' }), { key: TUE, minutes: 0 }), '2026-12-17', 'Thursday');
});

test('utcStamp converts Amman time to UTC, including across midnight', () => {
  assert.equal(utcStamp('2026-12-19', '07:15'), '20261219T041500Z');
  assert.equal(utcStamp('2026-12-19', '02:00'), '20261218T230000Z', 'early class falls on the day before in UTC');
  assert.equal(utcStamp('2026-12-19', '18:45', 60), '20261219T164500Z', 'end time is the start plus the length');
});

test('text is escaped for calendar files', () => {
  assert.equal(escapeText('Pads, Footwork; Round\\two\nline'), 'Pads\\, Footwork\\; Round\\\\two\\nline');
});

test('long lines fold at 75 octets and unfold to the original text', () => {
  const text = 'Strength Lab · Laith Qasem · '.repeat(6);
  const folded = foldLine(text);
  for (const part of folded.split('\r\n')) assert.ok(new TextEncoder().encode(part).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), text);
});

test('folding never splits an Arabic character', () => {
  const text = 'حصة القوة مع لايث قاسم، '.repeat(8);
  const folded = foldLine(text);
  assert.equal(folded.replace(/\r\n /g, ''), text, 'every character survives the fold');
});

const event: CalendarEvent = {
  id: 'd0-0',
  key: '2026-12-19',
  time: '07:15',
  minutes: 60,
  summary: 'Barbell Foundations · Laith Qasem',
  location: 'Unit 3, 27 Al-Nakheel Street, Khalda, Amman',
  description: 'Arrive 10 min early. Free cancellation up to 2 h before class.',
};

test('a calendar file has the event with UTC times and CRLF endings', () => {
  const text = buildCalendar([event], '20261215T100000Z');
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(text), 'every line ends with CRLF');
  const unfolded = text.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('DTSTART:20261219T041500Z'));
  assert.ok(unfolded.includes('DTEND:20261219T051500Z'));
  assert.ok(unfolded.includes('UID:d0-0-20261219@ironline.local'));
  assert.ok(unfolded.includes('SUMMARY:Barbell Foundations · Laith Qasem'));
  assert.equal((unfolded.match(/BEGIN:VEVENT/g) ?? []).length, 1);
});

test('a file with several bookings has one event each', () => {
  const text = buildCalendar([event, { ...event, id: 'd3-1', key: '2026-12-22' }], '20261215T100000Z');
  assert.equal((text.match(/BEGIN:VEVENT/g) ?? []).length, 2);
  assert.equal((text.match(/END:VEVENT/g) ?? []).length, 2);
});

test('stampOf writes a UTC stamp', () => {
  assert.equal(stampOf(new Date(Date.UTC(2026, 11, 15, 9, 5, 7))), '20261215T090507Z');
});

test('parseBookings keeps real slot ids once, and drops junk', () => {
  const ids = schedule.map((s) => s.id);
  const first = ids[0];
  const second = ids[1];
  assert.deepEqual(parseBookings(null), []);
  assert.deepEqual(parseBookings('nope'), []);
  assert.deepEqual(parseBookings({ booked: 'd0-0' }), []);
  assert.deepEqual(parseBookings({ booked: [first, first, 'd9-9', 3, null, second] }), [first, second]);
  assert.deepEqual(parseBookings({ wait: [first] }), [], 'the waitlist is not a booking');
});
