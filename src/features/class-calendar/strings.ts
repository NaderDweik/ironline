// Copy for the class calendar. Arabic mirrors the English keys one to one.
const en = {
  kicker: 'Calendar',
  title: 'Put your classes in your calendar',
  lede: 'Each class you have booked on this device can go into your phone or computer calendar. A download is one file that opens in Google, Apple or Outlook calendar.',
  empty: 'You have no booked classes yet. Book one on the timetable and it will appear here.',
  toTimetable: 'Go to the timetable',
  listTitle: 'Your booked classes',
  addOne: 'Add to calendar',
  addOneLabel: 'Add {name} on {date} to calendar',
  addAll: 'Add all booked classes ({n})',
  downloaded: 'Calendar file downloaded. Open it to add the class.',
  downloadedAll: 'Calendar file downloaded with {n} classes. Open it to add them.',
  note: 'Times are Amman time. The file is made on this device. Nothing is sent or saved online.',
  link: 'Add to calendar',
  footer: 'Class calendar',
};

export const strings = {
  en,
  ar: {
    kicker: 'التقويم',
    title: 'ضع حصصك في تقويمك',
    lede: 'يمكن إضافة كل حصة حجزتها على هذا الجهاز إلى تقويم هاتفك أو حاسوبك. التنزيل ملف واحد يُفتح في تقويم Google أو Apple أو Outlook.',
    empty: 'ليس لديك حصص محجوزة بعد. احجز حصة من الجدول الأسبوعي وستظهر هنا.',
    toTimetable: 'انتقل إلى الجدول الأسبوعي',
    listTitle: 'حصصك المحجوزة',
    addOne: 'أضف إلى التقويم',
    addOneLabel: 'أضف {name} يوم {date} إلى التقويم',
    addAll: 'أضف كل الحصص المحجوزة ({n})',
    downloaded: 'تم تنزيل ملف التقويم. افتحه لإضافة الحصة.',
    downloadedAll: 'تم تنزيل ملف التقويم بـ {n} حصص. افتحه لإضافتها.',
    note: 'الأوقات بتوقيت عمّان. يُنشأ الملف على هذا الجهاز. لا يُرسل شيء ولا يُحفظ على الإنترنت.',
    link: 'أضف إلى التقويم',
    footer: 'تقويم الحصص',
  } satisfies typeof en,
};
