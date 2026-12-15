// Command palette: search the site's pages, classes and coaches. Pure, no DOM.

export type Kind = 'page' | 'class' | 'coach';

export interface Entry {
  kind: Kind;
  label: string;
  /** Extra text that can match too, such as a discipline or a coach's role. */
  detail: string;
  /** A hash route, for example "#/classes?d=strength". */
  href: string;
}

const MAX_QUERY = 80;

/**
 * Comparable text: no case, no accents or Arabic marks (harakat, tatweel), one form of alef, taa marbuta and alef maksura,
 * single spaces. Long input is cut short so a pasted paragraph cannot slow the search.
 */
export function normalize(input: string): string {
  return input
    .slice(0, MAX_QUERY)
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '') // accents, hamza seats and Arabic marks
    .replace(/ـ/g, '') // tatweel
    .replace(/ة/g, 'ه') // taa marbuta to haa
    .replace(/ى/g, 'ي') // alef maksura to yaa
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Entries matching every word of the query. Better matches come first: the label starts with the query, then a word of
 * the label starts with the first word, then the label contains it. With an empty query, the first `limit` entries are shown.
 */
export function search(query: string, entries: Entry[], limit = 8): Entry[] {
  const q = normalize(query);
  if (!q) return entries.slice(0, limit);
  const words = q.split(' ');
  const scored: { e: Entry; i: number; score: number }[] = [];
  entries.forEach((e, i) => {
    const label = normalize(e.label);
    const hay = `${label} ${normalize(e.detail)}`;
    if (!words.every((w) => hay.includes(w))) return;
    let score = 0;
    if (label.startsWith(q)) score += 4;
    if (label.split(' ').some((w) => w.startsWith(words[0]))) score += 2;
    if (label.includes(q)) score += 1;
    scored.push({ e, i, score });
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.slice(0, limit).map((x) => x.e);
}
