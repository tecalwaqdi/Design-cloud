export const MODULES = {
  tilawah: 'التلاوة', hifz: 'الحفظ', recite: 'التسميع', noorani: 'القاعدة النورانية', enrich: 'الإثراء اللغوي',
  live: 'الحلقات', achievements: 'إنجازي', suggestions: 'اقتراحاتي',
} as const
export const FEATURES = {
  sign: ['لغة الإشارة', 'التفسير بالإشارة وقاموس الكلمات، والتسميع بالكاميرا'],
  audio: ['الصوت', 'مشغّلات التلاوة في كل الصفحات'],
  clarity: ['وضوح الصوت', 'سرعة وتكرار وتقوية، والصوت في الأذن التي تختارها'],
  voice: ['تدريب الصوت', 'تمارين النفَس والمد ونطق الحروف، وترى شكل صوتك'],
  articulation: ['مخارج الحروف', 'قسم المخارج برسم الفم والمرآة'],
  aac: ['لوحة التواصل', 'عبارات جاهزة تُعرض بخط كبير أو تُنطق'],
  narration: ['قراءة الصفحة', 'زر يقرأ محتوى الصفحة صوتيًا'],
  bigText: ['خط كبير', 'تكبير كل النصوص والأزرار'],
  highContrast: ['تباين عالٍ', 'خلفية سوداء ونص أبيض وأصفر'],
  flash: ['تنبيه بالضوء', 'وميض هادئ حول الشاشة مع كل رسالة'],
  haptics: ['تنبيه بالاهتزاز', 'اهتزاز الجوال عند النجاح أو الخطأ'],
} as const
export type Feature = keyof typeof FEATURES
export type Module = keyof typeof MODULES
export const EVENTS = {
  read: 'قراءة سورة', review: 'مراجعة آية', ayah: 'إتقان آية', letter: 'إتقان مخرج حرف', voice: 'تدريب صوت حرف',
  lesson: 'إنهاء درس نوراني', sign: 'مشاهدة مقطع إشارة', word: 'معرفة كلمة بالإشارة', recite: 'تسميع مقبول', attend: 'حضور حلقة',
} as const
export type EventType = keyof typeof EVENTS
/** أحداث تُحتسب مرة كل يوم؛ وما عداها مرة واحدة فقط */
export const DAILY: EventType[] = ['read', 'review', 'voice']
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

/* ——— التحفيز ——— */
/** مستويات النور: الاسم، والنقاط التي يبدأ عندها */
export const LEVELS: [string, number][] = [['شمعة', 0], ['فانوس', 60], ['قنديل', 150], ['مصباح', 300], ['نجمة', 500], ['هلال', 800], ['قمر', 1200], ['بدر', 1800], ['فجر', 2600], ['شمس', 3800]]
export function levelOf(points: number) {
  const i = LEVELS.findLastIndex(l => points >= l[1]), next = LEVELS[i + 1]
  return { n: i + 1, name: LEVELS[i][0], from: LEVELS[i][1], next: next?.[0], to: next?.[1] }
}
export const GOALS = [15, 30, 60]
export const goalOf = (prefs: { goal?: number }) => GOALS.includes(prefs.goal!) ? prefs.goal! : 30
/** عدد المهام التي تفتح هدية اليوم، وأيام تحدي الأسبوع */
export const GIFT = { tasks: 3, points: 20 }, WEEKLY = { days: 5, points: 50 }
/** كل هدية تفتح لوحة من النقاط بهذا الترتيب: الاسم ورسمه في src/dots.tsx */
export const ITEMS: [string, string][] = [['هلال', 'crescent'], ['نجمة', 'star'], ['نخلة', 'palm'], ['قبة', 'dome'], ['فانوس', 'lamp'], ['كتاب', 'book'], ['قلم', 'pen'], ['زهرة', 'flower'], ['منارة', 'minaret'], ['قارب', 'boat'], ['جبل', 'mountain'], ['شمس', 'sun']]
export const CHEERS = { star: 'أحسنت', heart: 'أنا فخور بك', strong: 'استمر، أنت قوي', light: 'ما شاء الله', up: 'محاولة رائعة' } as const
export type CheerKind = keyof typeof CHEERS
