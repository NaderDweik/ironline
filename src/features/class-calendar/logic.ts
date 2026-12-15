// Class calendar: turn booked classes into an .ics file. Pure, no DOM.
// Class times are Amman time. Jordan has been on UTC+3 all year since 2022, so the offset is fixed here.
import { schedule, type ClassSlot } from '../../site/content';

export const AMMAN_OFFSET_HOURS = 3;
const DAY_MS = 86_400_000;

/** Booked slot ids from storage. Anything that is not a real slot id is dropped, and repeats count once. */
export function parseBookings(raw: unknown, slots: ClassSlot[] = schedule): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const booked = (raw as { booked?: unknown }).booked;
  if (!Array.isArray(booked)) return [];
  const ids = new Set(slots.map((s) => s.id));
  return [...new Set(booked.filter((x): x is string => typeof x === 'string' && ids.has(x)))];
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** Calendar key (YYYY-MM-DD) from a UTC-based date, for day arithmetic. */
const keyOfUtc = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
const utcOfKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Amman calendar day and minute of day for an instant. */
export function ammanNow(now: Date): { key: string; minutes: number } {
  const shifted = new Date(now.getTime() + AMMAN_OFFSET_HOURS * 3_600_000);
  return {
    key: keyOfUtc(shifted.getTime()),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

/** Timetable day index for a calendar key: 0 = Saturday … 6 = Friday (matches content.ts). */
export function weekIndex(key: string): number {
  const sundayFirst = new Date(utcOfKey(key)).getUTCDay(); // 0 = Sunday
  return (sundayFirst + 1) % 7;
}

const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/**
 * The next date a slot runs, counting from Amman today. A class that has already started today
 * moves to next week.
 */
export function nextOccurrence(slot: ClassSlot, today: { key: string; minutes: number }): string {
  const offset = (slot.day - weekIndex(today.key) + 7) % 7;
  const passed = offset === 0 && minutesOf(slot.time) <= today.minutes;
  const days = offset + (passed ? 7 : 0);
  return keyOfUtc(utcOfKey(today.key) + days * DAY_MS);
}

/** Start instant (UTC, as a calendar string) of a slot on a given Amman date. */
export function utcStamp(key: string, time: string, extraMinutes = 0): string {
  const [y, m, d] = key.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, h - AMMAN_OFFSET_HOURS, mi + extraMinutes));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00Z`;
}

/** RFC 5545 text escaping. */
export const escapeText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/** Fold a content line at 75 octets, never splitting a character, with CRLF and a leading space. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const size = enc.encode(ch).length;
    if (bytes + size > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // continuation lines start with a space
    }
    cur += ch;
    bytes += size;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export interface CalendarEvent {
  id: string; // slot id
  key: string; // Amman date
  time: string;
  minutes: number; // class length
  summary: string;
  location: string;
  description: string;
}

/** A complete calendar file for one or more events. Lines end with CRLF. */
export function buildCalendar(events: CalendarEvent[], stamp: string): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IRONLINE//Timetable//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}-${e.key.replace(/-/g, '')}@ironline.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utcStamp(e.key, e.time)}`,
      `DTEND:${utcStamp(e.key, e.time, e.minutes)}`,
      `SUMMARY:${escapeText(e.summary)}`,
      `LOCATION:${escapeText(e.location)}`,
      `DESCRIPTION:${escapeText(e.description)}`,
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** The stamp for DTSTAMP, in UTC. */
export const stampOf = (now: Date) =>
  `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
