export const MODULES = {
  tilawah: 'التلاوة', hifz: 'الحفظ', recite: 'التسميع', noorani: 'القاعدة النورانية', enrich: 'الإثراء اللغوي',
  live: 'الحلقات', achievements: 'إنجازي', suggestions: 'اقتراحاتي',
} as const
export const FEATURES = {
  sign: ['لغة الإشارة', 'التفسير بالإشارة وقاموس الكلمات، والتسميع بالكاميرا'],
  audio: ['الصوت', 'مشغّلات التلاوة في كل الصفحات'],
  articulation: ['مخارج الحروف', 'قسم المخارج برسم الفم والمرآة'],
  aac: ['لوحة التواصل', 'عبارات جاهزة تُعرض بخط كبير أو تُنطق'],
  narration: ['قراءة الصفحة', 'زر يقرأ محتوى الصفحة صوتيًا'],
  bigText: ['خط كبير', 'تكبير كل النصوص والأزرار'],
  highContrast: ['تباين عالٍ', 'خلفية سوداء ونص أبيض وأصفر'],
  haptics: ['تنبيه بالاهتزاز', 'اهتزاز الجوال عند النجاح أو الخطأ'],
} as const
export type Feature = keyof typeof FEATURES
export type Module = keyof typeof MODULES
export const EVENTS = {
  read: 'قراءة سورة', review: 'مراجعة آية', ayah: 'إتقان آية', letter: 'إتقان مخرج حرف',
  lesson: 'إنهاء درس نوراني', sign: 'مشاهدة مقطع إشارة', word: 'معرفة كلمة بالإشارة', recite: 'تسميع مقبول', attend: 'حضور حلقة',
} as const
export type EventType = keyof typeof EVENTS
/** أحداث تُحتسب مرة كل يوم؛ وما عداها مرة واحدة فقط */
export const DAILY: EventType[] = ['read', 'review']
export const LETTERS = [...'ءابتثجحخدذرزسشصضطظعغفقكلمنهوي']
/** عدد آيات السور المتاحة: الفاتحة وجزء عمّ */
export const AYAHS: Record<number, number> = {
  1:7,78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,
  97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6 }

/** نسبة تباين اللون مع الأبيض (WCAG) */
export function contrastWithWhite(hex: string) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  return 1.05 / (.2126 * v[0] + .7152 * v[1] + .0722 * v[2] + .05)
}
