// Copy for the command palette. Arabic mirrors the English keys one to one.
const en = {
  open: 'Search the site',
  label: 'Search',
  title: 'Search the site',
  placeholder: 'Search classes, coaches and pages',
  results: 'Results',
  count: '{n} results',
  none: 'No match for "{q}". Try a class, a coach or a page name.',
  hint: 'Ctrl or Cmd with K opens search. Arrow keys move, Enter opens, Esc closes.',
  close: 'Close',
  kinds: { page: 'Page', class: 'Class', coach: 'Coach' },
};

export const strings = {
  en,
  ar: {
    open: 'ابحث في الموقع',
    label: 'بحث',
    title: 'ابحث في الموقع',
    placeholder: 'ابحث عن حصة أو مدرب أو صفحة',
    results: 'النتائج',
    count: '{n} نتيجة',
    none: 'لا توجد نتيجة لـ "{q}". جرّب اسم حصة أو مدرب أو صفحة.',
    hint: 'اضغط Ctrl أو Cmd مع K لفتح البحث. الأسهم للتنقل، وEnter للفتح، وEsc للإغلاق.',
    close: 'إغلاق',
    kinds: { page: 'صفحة', class: 'حصة', coach: 'مدرب' },
  } satisfies typeof en,
};
