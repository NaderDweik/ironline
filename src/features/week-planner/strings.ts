// Copy for the week planner. Arabic mirrors the English keys one to one.
const en = {
  kicker: 'Week planner',
  title: 'Plan your training week',
  lede: 'Choose a goal and how many days you can train. You get one class a day, with the mix that suits the goal and rest days spread out.',
  goalLabel: 'Goal',
  strength: 'Get stronger',
  conditioning: 'Build fitness',
  mobility: 'Move better',
  days: 'Training days (1 to 6)',
  invalid: 'Choose between 1 and 6 training days.',
  yourWeek: 'Your week',
  rest: 'Rest day',
  openGym: 'Open gym, no class',
  short: 'Only {n} of {asked} days could be filled from this timetable.',
  link: 'Plan my training week',
  footer: 'Week planner',
};

export const strings = {
  en,
  ar: {
    kicker: 'مخطط الأسبوع',
    title: 'خطط أسبوع تدريبك',
    lede: 'اختر هدفك وعدد الأيام التي تستطيع التدريب فيها. تحصل على حصة واحدة في اليوم بما يناسب هدفك، مع أيام راحة موزعة على الأسبوع.',
    goalLabel: 'الهدف',
    strength: 'أن تصبح أقوى',
    conditioning: 'بناء اللياقة',
    mobility: 'مرونة وحركة أفضل',
    days: 'أيام التدريب (من 1 إلى 6)',
    invalid: 'اختر عدداً من أيام التدريب بين 1 و6.',
    yourWeek: 'أسبوعك',
    rest: 'يوم راحة',
    openGym: 'صالة مفتوحة، دون حصة',
    short: 'لا يتسع الجدول إلا لـ{n} من أصل {asked} أيام تدريب.',
    link: 'خطط أسبوع تدريبي',
    footer: 'مخطط الأسبوع',
  } satisfies typeof en,
};
