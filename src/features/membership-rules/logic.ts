// Membership rules: freeze, upgrade and cancel, priced by the day. Pure, no DOM.
// The rules here are the example policy this demo shows. Prices come from the site's own plan table.
import { billingMonths, planPrices, type Billing, type PlanId } from '../../site/content';

export const FREEZE_MAX = 30;
export const PLAN_ORDER: PlanId[] = ['core', 'unlimited', 'coached'];
const DAY_MS = 86_400_000;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type Action = 'freeze' | 'upgrade' | 'cancel';
export type Problem = 'start' | 'on' | 'days' | 'plan';

export interface Period { start: Date; end: Date; days: number; months: number }

/** A calendar day in local time. Returns null for anything that is not a real date. */
export function parseDay(s: string): Date | null {
  const m = DAY_RE.exec(s);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Adds months and keeps the day, or the last day of a shorter month (31 Jan plus one month is 28 or 29 Feb). */
export function addMonths(d: Date, n: number): Date {
  const total = d.getMonth() + n;
  const y = d.getFullYear() + Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d.getDate(), last));
}

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Whole calendar days between two local dates. Rounding absorbs daylight saving hours. */
export const dayDiff = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY_MS);

/** The paid period that starts on `start`, ending the day the next payment falls due (not included). */
export function periodOf(start: Date, billing: Billing): Period {
  const months = billingMonths[billing];
  const end = addMonths(start, months);
  return { start, end, days: dayDiff(start, end), months };
}

/** Money in fils (1 JOD = 1000 fils), so the day shares never drift by rounding. */
export const jod = (fils: number) => (fils / 1000).toFixed(3);

/** Extra cost of moving to a higher plan from `on` to the end of the paid period: the monthly difference, shared by days left. */
export function upgradeFils(from: PlanId, to: PlanId, billing: Billing, period: Period, on: Date): number {
  const perMonth = (planPrices[to][billing] - planPrices[from][billing]) * 1000;
  const left = dayDiff(on, period.end);
  return Math.round((perMonth * period.months * left) / period.days);
}

export interface Request {
  action: Action;
  plan: PlanId;
  billing: Billing;
  start: string;
  on: string;
  to?: PlanId;
  days?: number;
}

export type Outcome =
  | { ok: true; action: 'freeze'; from: Date; last: Date; renewal: Date; period: Period }
  | { ok: true; action: 'upgrade'; to: PlanId; fils: number; left: number; renewal: Date; period: Period }
  | { ok: true; action: 'cancel'; lastDay: Date; period: Period }
  | { ok: false; why: Problem };

/** Works out what a member's request costs and when it takes effect. Every date is a local calendar day. */
export function rule(r: Request): Outcome {
  const start = parseDay(r.start);
  if (!start) return { ok: false, why: 'start' };
  const period = periodOf(start, r.billing);
  const on = parseDay(r.on);
  if (!on || on < period.start || on >= period.end) return { ok: false, why: 'on' };

  if (r.action === 'freeze') {
    const days = r.days ?? 0;
    if (!Number.isInteger(days) || days < 1 || days > FREEZE_MAX) return { ok: false, why: 'days' };
    return { ok: true, action: 'freeze', from: on, last: addDays(on, days - 1), renewal: addDays(period.end, days), period };
  }
  if (r.action === 'upgrade') {
    const to = r.to;
    if (!to || PLAN_ORDER.indexOf(to) <= PLAN_ORDER.indexOf(r.plan)) return { ok: false, why: 'plan' };
    return { ok: true, action: 'upgrade', to, fils: upgradeFils(r.plan, to, r.billing, period, on), left: dayDiff(on, period.end), renewal: period.end, period };
  }
  return { ok: true, action: 'cancel', lastDay: addDays(period.end, -1), period };
}

/** Weeks for a month view, Sunday first. Empty cells are null. */
export function monthCells(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}
