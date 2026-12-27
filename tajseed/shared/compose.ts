/** يفكك البطاقة إلى حروف وحركات، ليراها من لا يسمعها */
const NAMES: Record<string, string> = { 'ا': 'ألف', 'أ': 'همزة', 'إ': 'همزة', 'آ': 'همزة ممدودة', 'ء': 'همزة', 'ؤ': 'همزة', 'ئ': 'همزة', 'ٱ': 'همزة وصل', 'ب': 'باء', 'ت': 'تاء', 'ة': 'تاء مربوطة', 'ث': 'ثاء', 'ج': 'جيم', 'ح': 'حاء', 'خ': 'خاء', 'د': 'دال', 'ذ': 'ذال', 'ر': 'راء', 'ز': 'زاي', 'س': 'سين', 'ش': 'شين', 'ص': 'صاد', 'ض': 'ضاد', 'ط': 'طاء', 'ظ': 'ظاء', 'ع': 'عين', 'غ': 'غين', 'ف': 'فاء', 'ق': 'قاف', 'ك': 'كاف', 'ل': 'لام', 'م': 'ميم', 'ن': 'نون', 'ه': 'هاء', 'و': 'واو', 'ي': 'ياء', 'ى': 'ألف مقصورة' }
export type Haraka = 'fatha' | 'kasra' | 'damma' | 'fathatan' | 'kasratan' | 'dammatan' | 'sukun' | 'shadda' | 'dagger' | 'maddah'
export const HARAKAT: Record<Haraka, { mark: string; name: string; look: string; lips?: 'open' | 'spread' | 'round' }> = {
  fatha: { mark: 'َ', name: 'فتحة', look: 'افتح فمك', lips: 'open' }, kasra: { mark: 'ِ', name: 'كسرة', look: 'اخفض فكك وابسط شفتيك', lips: 'spread' }, damma: { mark: 'ُ', name: 'ضمة', look: 'ضم شفتيك', lips: 'round' },
  fathatan: { mark: 'ً', name: 'فتحتان', look: 'افتح فمك، وفي آخرها نون ساكنة', lips: 'open' }, kasratan: { mark: 'ٍ', name: 'كسرتان', look: 'اخفض فكك، وفي آخرها نون ساكنة', lips: 'spread' }, dammatan: { mark: 'ٌ', name: 'ضمتان', look: 'ضم شفتيك، وفي آخرها نون ساكنة', lips: 'round' },
  sukun: { mark: 'ْ', name: 'سكون', look: 'الحرف بلا حركة' }, shadda: { mark: 'ّ', name: 'شدة', look: 'الحرف مرتان: ساكن ثم متحرك' }, dagger: { mark: 'ٰ', name: 'ألف صغيرة', look: 'تُمد مثل الألف', lips: 'open' }, maddah: { mark: 'ٓ', name: 'مدّة', look: 'علامة مد زائد' } }
const BY = new Map<string, Haraka>([...(Object.entries(HARAKAT) as [Haraka, { mark: string }][]).map(([k, v]) => [v.mark, k] as [string, Haraka]), ['ۡ', 'sukun']])
export type Part = { letter: string; name: string; marks: Haraka[]; madd: boolean; silent: boolean }
export function compose(cell: string): Part[] {
  const out: Part[] = []
  for (const ch of cell.normalize('NFC')) {
    const h = BY.get(ch)
    if (h) out.at(-1)?.marks.push(h)
    else if (NAMES[ch]) out.push({ letter: ch, name: NAMES[ch], marks: [], madd: false, silent: false })
  }
  out.forEach((p, i) => {
    p.marks.sort((a, b) => +(b === 'shadda') - +(a === 'shadda'))
    const v = out[i - 1]?.marks
    p.madd = !p.marks.length && !!v && ((p.letter === 'ا' && v.includes('fatha')) || (p.letter === 'و' && v.includes('damma')) || (p.letter === 'ي' && v.includes('kasra')))
  })
  // في الكلمة المشكولة: ما خلا من العلامة وليس مدًا يُكتب ولا يُنطق وحده (لام شمسية، ألف التنوين)
  if (voweled(out)) out.forEach((p, i) => { p.silent = i > 0 && !p.marks.length && !p.madd })
  return out
}
/** علامات الرسم العثماني لا يدعمها خط الواجهة؛ تُعرض بخط المصحف */
export const uthmani = (s: string) => /[\u0653\u0670\u0671\u06D6-\u06ED\u08F0-\u08F2]/.test(s)
export const voweled = (parts: Part[]) => parts.some(p => p.marks.some(m => m !== 'maddah'))
/** حرف الرسم في صفحة المخارج */
export const baseLetter = (l: string) => 'أإؤئآٱ'.includes(l) ? 'ء' : l === 'ة' ? 'ت' : l === 'ى' ? 'ا' : l
/** إيقاع تقريبي بالمللي ثانية: قصير للحركة، طويل للمد. وسيلة إيضاح لا مقدار تجويدي */
export function rhythm(parts: Part[]) {
  return parts.filter(p => !p.silent).map(p => ({ label: p.letter + p.marks.map(m => HARAKAT[m].mark).join(''), ms: p.madd || p.marks.includes('dagger') ? 600 : (p.marks.includes('shadda') ? 200 : 0) + (p.marks.includes('sukun') ? 120 : 250) }))
}
