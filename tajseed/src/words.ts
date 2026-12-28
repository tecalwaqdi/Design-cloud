import { ALL_SURAHS } from './core'
/** الكلمة كما في المصحف دون علامات الوقف. الحركات تبقى، لأن «مَلِك» غير «مَلَك» */
export const wordKey = (w: string) => w.replace(/[\u06D6-\u06DC\u06DE\u06E9]/g, '')
const bare = (w: string, dagger: string) => w.replace(/\u0670/g, dagger).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08F0-\u08F2]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
export type Word = { w: string; n: number; surahs: number[]; keys: string[] }
let cache: Word[] | null = null
/** كل كلمات السور المتاحة، الأكثر تكرارًا أولًا */
export function allWords(): Word[] {
  if (cache) return cache
  const m = new Map<string, Word>()
  for (const s of ALL_SURAHS) for (const a of s.ayahs) for (const t of a.split(' ')) { const w = wordKey(t); if (!w) continue; const x = m.get(w) ?? { w, n: 0, surahs: [], keys: [bare(w, ''), bare(w, 'ا')] }; x.n++; if (!x.surahs.includes(s.id)) x.surahs.push(s.id); m.set(w, x) }
  return cache = [...m.values()].sort((a, b) => b.n - a.n)
}
/** أدوات وضمائر قلّما تُفرد بإشارة، فلا تُقترح للتصوير أولًا */
const TOOLS = new Set('ان انا انه انهم انما ما وما فما بما مما في وفي فيها فيه فيهم اذا واذا فاذا اذ واذ ثم الا الذي الذين والذين التي من ومن فمن لمن كلا لا ولا فلا على وعلى الي والي او ام هم وهم هو وهو هي وهي له لها لهم لكم لي عن عنه عنها لم ولم الم لن هل به بها بهم منه منها منهم قد وقد لقد عليه عليها عليهم عليكم ذلك هذا هذه هولاء اولئك كان كانوا كيف حتي سوف لو بل ليس علي الي اليه'.split(' '))
export const isTool = (x: Word) => x.keys.some(k => TOOLS.has(k))
export const findWords = (q: string) => { const k = bare(q.trim(), ''); return k.length < 2 ? [] : allWords().filter(x => x.keys.some(y => y.includes(k))) }
export const formsOf = (data: string) => data.split(/\s+/).filter(Boolean)

const SAVED = 'tj-saved'
/** كلمات حفظها الطالب في هذا الجهاز */
export const savedWords = (): number[] => { try { return JSON.parse(localStorage.getItem(SAVED) ?? '[]') } catch { return [] } }
export const toggleWord = (id: number) => { const s = savedWords(), n = s.includes(id) ? s.filter(x => x !== id) : [...s, id]; try { localStorage.setItem(SAVED, JSON.stringify(n)) } catch { /* لا يُحفظ */ } return n }
/** كلمة بالإملاء المعتاد دون تشكيل ولا علامات */
export const plain = (w: string) => bare(w, 'ا').replace(/[^\u0621-\u064A0-9 ]/g, ' ').replace(/ء/g, '').replace(/\s+/g, ' ').trim()
