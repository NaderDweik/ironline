// Theme choice. Night is the default for everyone. Light shows only when the visitor picks
// "Light", or picks "System" while the device asks for light. Pure, no DOM.

export type Choice = 'dark' | 'light' | 'system';
export type Theme = 'light' | 'dark';

export const CHOICES: readonly Choice[] = ['dark', 'light', 'system'];

/** The stored value if it is a known choice, otherwise null (junk, empty or unavailable storage). */
export function parseStored(value: unknown): Choice | null {
  return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

/** The theme to show. Nothing saved means night, whatever the device setting is. */
export function resolveTheme(stored: Choice | null, systemPrefersLight: boolean): Theme {
  if (stored === 'light') return 'light';
  if (stored === 'system') return systemPrefersLight ? 'light' : 'dark';
  return 'dark';
}
