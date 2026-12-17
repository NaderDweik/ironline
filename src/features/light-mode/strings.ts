// Copy for the theme switch. Arabic mirrors the English keys one to one.
const en = {
  label: 'Theme',
  dark: 'Dark',
  light: 'Light',
  system: 'System',
  hint: 'Dark is the default. System follows your device setting.',
};

export const strings = {
  en,
  ar: {
    label: 'المظهر',
    dark: 'داكن',
    light: 'فاتح',
    system: 'النظام',
    hint: 'المظهر الداكن هو الافتراضي. خيار النظام يتبع إعداد جهازك.',
  } satisfies typeof en,
};
