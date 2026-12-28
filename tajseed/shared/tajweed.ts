/* أحكام التجويد من علامات رسم المصحف نفسه، برواية حفص.
   المصحف يعلّم الحكم بالرسم: النون الخالية من السكون مدغمة أو مخفاة، والميم الصغيرة إقلاب، وعلامة المد فوق حرفه. */
export const RULES = {
  ghunna: ['غنّة', 'صوت يخرج من الأنف قدر حركتين. ضع إصبعك على أنفك لتشعر باهتزازه.', 'gold'],
  idgham: ['إدغام بغنّة', 'لا تنطق النون وحدها. أدخلها في الحرف التالي مع صوت من الأنف.', 'ok'],
  idghamPure: ['إدغام بلا غنّة', 'اترك النون، وانطق الحرف التالي مشددًا من غير صوت من الأنف.', 'ok'],
  ikhfa: ['إخفاء', 'لا تُلصق لسانك عند النون. أخفها مع صوت من الأنف قدر حركتين.', 'gold'],
  iqlab: ['إقلاب', 'تصير النون ميمًا مع صوت من الأنف. تتقارب الشفتان ثم تنطق الباء.', 'gold'],
  izhar: ['إظهار', 'انطق النون واضحة: طرف اللسان يلمس أعلى الفم، بلا إطالة.', 'plain'],
  ikhfaM: ['إخفاء شفوي', 'ميم خفيفة بين الشفتين مع صوت من الأنف، ثم الباء.', 'gold'],
  idghamM: ['إدغام شفوي', 'ميمان في ميم واحدة مشددة، مع صوت من الأنف.', 'ok'],
  qalqala: ['قلقلة', 'الحرف ساكن، فينفتح مخرجه بنبرة صغيرة من غير حركة.', 'bad'],
  muttasil: ['مد واجب متصل', 'بعد حرف المد همزة في الكلمة نفسها. أطل الصوت 4 أو 5 حركات.', 'long'],
  munfasil: ['مد جائز منفصل', 'بعد حرف المد همزة في أول الكلمة التالية. أطل الصوت 4 أو 5 حركات.', 'long'],
  lazim: ['مد لازم', 'بعد حرف المد حرف مشدد أو ساكن. أطل الصوت 6 حركات.', 'long'],
} as const satisfies Record<string, readonly [string, string, string]>
export type Rule = keyof typeof RULES
export type Hit = { k: Rule; w: string }

const SUKUN = '\u06E1', SHADDA = '\u0651', MADDAH = '\u0653', CLOSED = /[\u064B-\u064D]/, OPEN = /[\u08F0-\u08F2]/, MEEM = /[\u06E2\u06ED]/, VOWEL = /[\u064B-\u0650\u0670\u08F0-\u08F2]/
const THROAT = 'ءأإؤئهعحغخ', HAMZA = 'ءأإؤئ'
type L = { c: string; m: string; w: number; first: boolean; last: boolean }
export function tajweed(ayah: string): Hit[] {
  const words = ayah.replace(/[\u06D6-\u06DB\u06DE\u06E9]/g, '').split(' ').filter(Boolean), a: L[] = [], out: Hit[] = []
  words.forEach((w, wi) => {
    const from = a.length
    for (const ch of w) {
      if (/[\u0621-\u063A\u0641-\u064A\u0671]/.test(ch)) a.push({ c: ch, m: '', w: wi, first: a.length === from, last: false })
      else if (ch === '\u0640') continue // التطويل حامل للعلامة فقط
      else if (ch === '\u0654' && a.length > from) a.push({ c: 'ء', m: '', w: wi, first: false, last: false }) // همزة على التطويل
      else if (a.length > from) a[a.length - 1].m += ch
    }
    if (a.length > from) a[a.length - 1].last = true
  })
  const end = words.length - 1, add = (k: Rule, i: number, j = i) => { const w = words.slice(a[i].w, a[j].w + 1).join(' '); if (!out.some(x => x.k === k && x.w === w)) out.push({ k, w }) }
  a.forEach((x, i) => {
    // الحرف المنطوق التالي: نتخطى ألف التنوين وما بعدها في آخر الكلمة
    let n = i + 1; const tan = CLOSED.test(x.m) || OPEN.test(x.m) || (MEEM.test(x.m) && x.c !== 'ن')
    if (tan) while (a[n] && a[n].w === x.w) n++
    const y = a[n], stop = tan && x.w === end // الوقف في آخر الآية يُذهب حكم التنوين
    const bareNoon = x.c === 'ن' && !x.m, noon = !stop && y && (tan || (x.c === 'ن' && !VOWEL.test(x.m) && !x.m.includes(SHADDA)))
    if (noon) {
      if (MEEM.test(x.m)) add('iqlab', i, n)
      else if ((x.m.includes(SUKUN) || CLOSED.test(x.m)) && THROAT.includes(y.c)) add('izhar', i, n)
      else if (bareNoon || OPEN.test(x.m)) add('يومن'.includes(y.c) ? 'idgham' : 'لر'.includes(y.c) ? 'idghamPure' : 'ikhfa', i, n)
    }
    if (x.c === 'م' && !x.m && x.last && y) { if (y.c === 'ب') add('ikhfaM', i, n); else if (y.c === 'م') add('idghamM', i, n) }
    if ('نم'.includes(x.c) && x.m.includes(SHADDA)) {
      const p = a[i - 1], merged = x.first && p && ((p.c === 'ن' && !p.m) || (p.c === 'م' && !p.m) || prevTanween(a, i))
      if (!merged) add('ghunna', i)
    }
    if ('قطبجد'.includes(x.c) && (x.m.includes(SUKUN) || (x.w === end && x.last))) add('qalqala', i)
    // «ءا» مد بدل لا يُطال، وألف الجماعة بعد الواو لا تُنطق
    if (x.m.includes(MADDAH) && !HAMZA.includes(x.c)) {
      const z = a[i + 1], q = z && z.w === x.w && z.last && z.c === 'ا' && z.m.includes('\u0652') ? i + 2 : i + 1, y = a[q]
      const call = /^[وف]?[يه]$/.test(a.filter(z => z.w === x.w).slice(0, i - a.findIndex(z => z.w === x.w) + 1).map(z => z.c).join('')) && x.m.includes('\u0670') // «يا» و«ها» كلمتان في رسم واحد
      if (y && y.w === x.w && HAMZA.includes(y.c)) add(call ? 'munfasil' : 'muttasil', i)
      else if (y && y.w === x.w) add('lazim', i)
      else if (y && x.w !== end) add('munfasil', i, q)
    }
  })
  return out
}
const prevTanween = (a: L[], i: number) => { for (let k = i - 1; k >= 0 && a[k].w === a[i].w - 1; k--) if (OPEN.test(a[k].m)) return true; return false }
