// Links in the tools row of the footer. Each tool adds one line.
export interface ToolLink { hash: string; en: string; ar: string }

export const toolLinks: ToolLink[] = [
  { hash: '#/comfort', en: 'Comfort settings', ar: 'إعدادات الراحة' },
  { hash: '#/offline', en: 'Use offline', ar: 'الاستخدام دون إنترنت' },
  { hash: '#/privacy', en: 'Your data', ar: 'بياناتك' },
  { hash: '#/membership', en: 'Membership rules', ar: 'قواعد العضوية' },
  { hash: '#/guest-pass', en: 'Guest pass', ar: 'بطاقة ضيف' },
  { hash: '#/year-in-iron', en: 'Year in iron', ar: 'سنتي في الحديد' },
  { hash: '#/sessions', en: 'Skill sessions', ar: 'جلسات المهارات' },
  { hash: '#/manage', en: 'My session booking', ar: 'حجز الجلسة' },
  { hash: '#/desk', en: 'Team sign-in', ar: 'دخول الفريق' },
];
