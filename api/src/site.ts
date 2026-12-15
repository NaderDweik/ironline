// What can be booked here, when, for how many people and for how much.
export interface Item {
  id: string;
  name: { en: string; ar: string };
  about: { en: string; ar: string };
  minutes: number;
  /** people per session */
  places: number;
  /** price for one person, in fils (1000 fils = 1 JOD) */
  fils: number;
  /** 0 is Sunday */
  weekdays: number[];
  /** start times in Amman, HH:MM */
  times: string[];
}
export interface Site {
  /** first letters of every booking code */
  code: string;
  /** where the demo keeps its data in the browser */
  store: string;
  name: { en: string; ar: string };
  desk: { en: string; ar: string };
  items: Item[];
}
export const site: Site = {
  code: 'IL',
  store: 'ironline:api:',
  name: { en: 'IRONLINE', ar: 'آيرونلاين' },
  desk: { en: 'Gym desk', ar: 'مكتب النادي' },
  items: [
    {
      id: 'first-barbell',
      name: { en: 'First barbell', ar: 'البار لأول مرة' },
      about: { en: 'Squat, press and deadlift with an empty bar until they feel right.', ar: 'القرفصاء والضغط والرفعة الميتة ببار فارغ حتى تصبح مريحة.' },
      minutes: 75,
      places: 6,
      fils: 8000,
      weekdays: [1, 3, 6],
      times: ['10:00', '18:00'],
    },
    {
      id: 'mobility',
      name: { en: 'Mobility hour', ar: 'ساعة المرونة' },
      about: { en: 'Hips, ankles and shoulders for people who sit all day.', ar: 'الورك والكاحل والكتف لمن يجلس طوال اليوم.' },
      minutes: 60,
      places: 12,
      fils: 5000,
      weekdays: [0, 2, 4],
      times: ['07:00', '19:30'],
    },
    {
      id: 'movement-check',
      name: { en: 'Movement check', ar: 'فحص الحركة' },
      about: { en: 'Five simple tests with a coach, and a page with what to work on.', ar: 'خمسة اختبارات بسيطة مع مدرّب، وورقة بما يحتاج إلى عمل.' },
      minutes: 30,
      places: 2,
      fils: 10000,
      weekdays: [0, 2, 4, 6],
      times: ['12:00', '12:30', '17:00'],
    },
  ],
};
