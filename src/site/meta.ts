import type { DemoMeta } from '../types';

export const meta: DemoMeta = {
  slug: 'ironline',
  domain: 'ironline.fit',
  name: { en: 'IRONLINE', ar: 'آيرونلاين' },
  type: { en: 'Strength & conditioning gym', ar: 'نادي قوة ولياقة بدنية' },
  tagline: {
    en: 'A coached training floor in Khalda for people who want to get properly strong.',
    ar: 'صالة تدريب بإشراف مدربين في خلدا، لمن يريد أن يصبح قوياً فعلاً.',
  },
  brief: {
    en: 'Ironline ran its whole timetable through Instagram stories and WhatsApp replies. Members missed classes, coaches double-booked spots, and new visitors had no idea where to start.',
    ar: 'كانت آيرونلاين تدير جدول حصصها عبر ستوريات إنستغرام وردود واتساب. المشتركون يفوّتون الحصص، والأماكن تُحجز مرتين، والزوار الجدد لا يعرفون من أين يبدؤون.',
  },
  solution: {
    en: 'A bold, bilingual site built around a live weekly timetable: filter by discipline and time, book or waitlist a spot in one tap, then claim a free trial pass that tells the front desk exactly what you came for.',
    ar: 'موقع جريء بلغتين مبني حول جدول أسبوعي حيّ: فلترة حسب التخصص والوقت، حجز مكان أو دخول قائمة الانتظار بلمسة واحدة، ثم تذكرة تجربة مجانية تخبر الاستقبال بما جئت من أجله تماماً.',
  },
  features: {
    en: [
      'Weekly timetable with discipline & time filters',
      'One-tap booking, waitlist and “My bookings”',
      'Membership plans with animated billing toggle',
      'Illustrated coach profiles',
      'Free trial pass form with live ticket preview',
      'Training split helper',
      'Member dashboard with bookings, streak and macro calculator',
      'One-rep max calculator with plate loader and percentage table',
      'Workout timer for EMOM, AMRAP and Tabata with beeps',
      'Week planner: one class a day for your goal and training days',
      'Light theme you can switch on or let follow your device; dark stays the default',
      'Lift log: sets, reps, personal bests and a progress line per lift',
      'Warm-up builder by class and sore areas, with a guided countdown',
    ],
    ar: [
      'جدول أسبوعي مع فلترة حسب التخصص والوقت',
      'حجز بلمسة واحدة وقائمة انتظار و«حجوزاتي»',
      'اشتراكات مع مفتاح مدة دفع متحرّك',
      'ملفات مدربين برسوم توضيحية',
      'نموذج تذكرة تجربة مجانية مع معاينة حيّة',
      'مساعد تقسيم التمارين',
      'لوحة عضو مع الحجوزات والسلسلة وحاسبة الماكروز',
      'حاسبة أقصى تكرار واحد مع محمّل الأوزان وجدول النسب',
      'مؤقت تمرين لـ EMOM وAMRAP وتاباتا مع تنبيهات صوتية',
      'مخطط أسبوع: حصة واحدة في اليوم حسب هدفك وأيام تدريبك',
      'مظهر فاتح تفعّله بنفسك أو تجعله يتبع جهازك، والمظهر الداكن هو الافتراضي',
      'سجل رفعات: مجموعات وتكرارات وأفضل الأرقام وخط تقدم لكل حركة',
      'إعداد إحماء حسب الحصة والمناطق المتعبة، مع عدّ تنازلي إرشادي',
    ],
  },
  views: ['', 'classes', 'plans', 'coaches', 'join', 'account', 'one-rep-max', 'workout-timer', 'week-planner', 'lift-log', 'warm-up'],
  pages: {
    en: ['Home', 'Classes', 'Plans', 'Coaches', 'Free trial', 'One-rep max', 'Workout timer', 'Week planner', 'Lift log', 'Warm-up builder'],
    ar: ['الرئيسية', 'الحصص', 'الاشتراكات', 'المدربون', 'تجربة مجانية', 'أقصى تكرار واحد', 'مؤقت التمرين', 'مخطط الأسبوع', 'سجل الرفعات', 'إعداد الإحماء'],
  },
  palette: [
    { name: { en: 'Iron black', ar: 'أسود الحديد' }, hex: '#0e0e0d' },
    { name: { en: 'Volt lime', ar: 'أخضر ليموني' }, hex: '#c8f169' },
    { name: { en: 'Chalk', ar: 'طباشير' }, hex: '#f2f0ea' },
    { name: { en: 'Signal orange', ar: 'برتقالي إشارة' }, hex: '#ff5a1f' },
    { name: { en: 'Steel', ar: 'فولاذي' }, hex: '#8b9096' },
  ],
  fonts: [
    { role: { en: 'Headings', ar: 'العناوين' }, family: 'Anton' },
    { role: { en: 'Body', ar: 'النصوص' }, family: 'Inter Tight' },
    { role: { en: 'Arabic headings', ar: 'العناوين العربية' }, family: 'Alexandria' },
    { role: { en: 'Arabic body', ar: 'النصوص العربية' }, family: 'Readex Pro' },
  ],
  fontsUrl:
    'https://fonts.googleapis.com/css2?family=Alexandria:wght@500;700;800;900&family=Anton&family=Inter+Tight:wght@400;500;600;700&family=Readex+Pro:wght@400;500;600;700&display=swap',
  themeColor: '#0e0e0d',
};
