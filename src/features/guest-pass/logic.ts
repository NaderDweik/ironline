// Guest pass: one code a month, shared as a link that opens on a suitable class. Pure, no DOM.
import { classDiscipline, disciplines, schedule, type ClassSlot, type Discipline } from '../../site/content';

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type GuestLevel = (typeof LEVELS)[number];
/** No 0, O, 1 or I: a code is read aloud and typed at the desk. 32 symbols, so bytes map with no bias. */
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_RE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
export const MAX_LINK = 2048;

export interface Pass { v: 1; m: string; c: string; g: Discipline; l: GuestLevel }

const pad = (n: number) => String(n).padStart(2, '0');
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Eight random bytes become a code such as K7QM-2XPD. */
export function codeFrom(bytes: Uint8Array): string {
  const chars = Array.from(bytes.subarray(0, 8), (b) => ALPHABET[b % ALPHABET.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** The stored pass for this month, or null if the stored value is junk or from another month. */
export function storedCode(raw: unknown, month: string): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const { m, c } = raw as { m?: unknown; c?: unknown };
  return m === month && typeof c === 'string' && CODE_RE.test(c) ? c : null;
}

/** Base64url of compact JSON, UTF-8 safe. */
export function toLink(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Reads the link back. Anything broken, too long or not UTF-8 gives null. */
export function fromLink(d: string): unknown {
  if (d.length > MAX_LINK || !B64URL_RE.test(d)) return null;
  try {
    const b64 = d.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(d.length / 4) * 4, '=');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

/** Checks each field of a pass link. Returns the pass, or null when any field is wrong. */
export function validPass(v: unknown): Pass | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  if (p.v !== 1) return null;
  if (typeof p.m !== 'string' || !MONTH_RE.test(p.m)) return null;
  if (typeof p.c !== 'string' || !CODE_RE.test(p.c)) return null;
  if (typeof p.g !== 'string' || !(disciplines as string[]).includes(p.g)) return null;
  if (typeof p.l !== 'string' || !(LEVELS as readonly string[]).includes(p.l)) return null;
  return { v: 1, m: p.m, c: p.c, g: p.g as Discipline, l: p.l as GuestLevel };
}

/** A pass works for its own calendar month only. */
export const passState = (p: Pass, now: Date): 'current' | 'ended' | 'early' =>
  p.m === monthKey(now) ? 'current' : p.m < monthKey(now) ? 'ended' : 'early';

const LEVEL_INDEX: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/**
 * The class to land on: the discipline's class closest to the guest's level, earliest in the week first.
 * `step` is 0 when the class is open to that level, 1 or 2 when it is a step up.
 */
export function suitableClass(g: Discipline, l: GuestLevel, slots: ClassSlot[] = schedule): { slot: ClassSlot; step: number } | null {
  const step = (s: ClassSlot) => (s.level === 'all' ? 0 : Math.abs(LEVEL_INDEX[s.level] - LEVEL_INDEX[l]));
  const best = slots
    .filter((s) => classDiscipline[s.cls] === g)
    .sort((a, b) => step(a) - step(b) || a.day - b.day || a.time.localeCompare(b.time))[0];
  return best ? { slot: best, step: step(best) } : null;
}

/** The shareable link: the page's own address plus the pass in the hash. */
export const passLink = (base: string, p: Pass) => `${base}#/guest-pass?d=${toLink(p)}`;
