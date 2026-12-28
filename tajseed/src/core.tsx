import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { capture, refused } from './capture'
import { studentHas, type Feature, GIFT, ITEMS, MODULES, type Module, WEEKLY, levelOf } from '../shared/config'
import { Link, useLocation } from 'react-router-dom'
import { Celebrate, type Party } from './fun'
import { Rosette } from './motif'
import { MAX_UPLOAD, PART, UPLOAD_TYPES, resolveMedia } from '../shared/embed'
import quran from '../shared/quran.json'
import * as L from 'lucide-react'
import { route } from './sound'

export type Need = { key: string; label: string; description: string; icon: string; modules: Module[]; features: Feature[]; enabled: number }
export type User = { id: number; name: string; email: string; role: 'student' | 'teacher' | 'admin' | 'parent'; need: string; prefs: { features?: Partial<Record<Feature, boolean>>; goal?: number }; grade: string; class_id: number | null; must_change: boolean }
export type Boot = { filled: string[]; settings: Record<string, string>; user: User | null; needs: Need[]; news: { id: number; title: string; body: string }[]; needsSetup: boolean }
export type Content = { id: number; title: string; body: string; data: string; url: string; ref: string; captions: string; clips?: string }
export type Gain = { gained: number; tasks: string[]; badges: string[]; points: number; gift: number; goal: boolean; week: boolean; chest: boolean }

/** آخر نسخة من الصفحات المتكررة: تظهر فورًا عند الرجوع إليها ثم تتحدّث. في الذاكرة فقط */
const KEEP = new Map<string, unknown>(), keeps = (p: string | null) => !!p && (p === '/home' || p === '/live' || p.startsWith('/content/'))

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  const go = () => fetch('/api' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout?.(method === 'GET' ? 15000 : 40000) })
  if (method !== 'GET' && !/^\/(live|progress)/.test(path)) KEEP.clear()
  // انقطاع أو زحمة لحظية: القراءة وتسجيل التقدم يُعادان مرة وحدهما لأن تكرارهما لا يضاعف شيئًا، وغيرهما لا يتكرر
  const again = method === 'GET' || path === '/progress', rest = () => new Promise(k => setTimeout(k, 500 + Math.random() * 1000))
  try {
    r = await go().catch(async e => { if (!again) throw e; await rest(); return go() })
    if (again && r.status >= 500) { await rest(); r = await go() }
  }
  catch { throw new Error('تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى.') }
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'حدث خطأ. حاول مرة أخرى.')
  return j
}

type Ctx = Boot & { reload: () => Promise<void>; toast: (t: string, bad?: boolean) => void; has: (f: Feature) => boolean; me: Need; log: (type: string, ref: string | number) => Promise<Gain | null>; gain: (g: Gain) => void; flash: () => void; pop: () => void; size: number; setSize: (n: number) => void; setView: (k: string) => void }
/** للإدارة وولي الأمر: كل الأقسام بلا تهيئة */
const PLAIN: Need = { key: 'none', label: 'الواجهة المعتادة', description: '', icon: 'user', modules: Object.keys(MODULES) as Module[], features: [], enabled: 1 }
export const SIZES = [1, 1.2, 1.4, 1.6]
export const isStaff = (u: User | null) => u?.role === 'admin' || u?.role === 'teacher'
const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

export function Provider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<Boot>(), [err, setErr] = useState(''), [toasts, setToasts] = useState<{ id: number; t: string; bad?: boolean }[]>([])
  const [party, setParty] = useState<Party[]>([]), [star, setStar] = useState(0), [size, setSize_] = useState(() => +(localStorage.getItem('tj-size') ?? 0)), [view, setView] = useState('')
  const path = useLocation().pathname, setSize = (n: number) => { localStorage.setItem('tj-size', String(n)); setSize_(n) }
  const n = useRef(0), box = useRef<HTMLDivElement>(null)
  // الطبقة العليا، حتى تظهر الرسائل فوق النوافذ المنبثقة
  useEffect(() => { const b = box.current; if (!b?.showPopover) return; if (b.matches(':popover-open')) b.hidePopover(); if (toasts.length) b.showPopover() }, [toasts])
  const reload = useCallback(async () => { try { setBoot(await api<Boot>('/boot')); setErr('') } catch (e: any) { setErr(e.message) } }, [])
  useEffect(() => { reload() }, [reload])
  const toast = useCallback((t: string, bad?: boolean) => { const id = ++n.current; setToasts(x => [...x.slice(-2), { id, t, bad }]); setTimeout(() => setToasts(x => x.filter(y => y.id !== id)), 5000) }, [])
  const u = boot?.user, preview = isStaff(u ?? null) && !path.startsWith('/admin'), me = boot && (boot.needs.find(x => x.key === (preview ? view : u?.role === 'student' ? u.need : '')) ?? (preview || u?.role === 'student' ? boot.needs[0] : PLAIN))
  const has = (f: Feature) => !!me && (preview ? me.features.includes(f) : u?.role === 'student' ? studentHas(me.features, u.prefs.features, f) : u?.prefs.features?.[f] ?? me.features.includes(f))
  const contrast = has('highContrast'), big = has('bigText') || (u?.role === 'student' && size >= 1.4), color = boot?.settings.color, name = boot?.settings.name, key = me?.key, scale = !u || preview || u.role === 'student' ? size || (has('bigText') ? 1.2 : 1) : 1
  useEffect(() => {
    const d = document.documentElement
    d.toggleAttribute('data-contrast', contrast); d.toggleAttribute('data-big', big); d.style.setProperty('--scale', String(scale)); d.dataset.need = key ?? 'none'
    if (color) d.style.setProperty('--house', color); if (name) document.title = name
  }, [contrast, big, color, name, key, scale])
  if (err && !boot) return <main className="public"><Empty title="تعذّر فتح المنصة" text={err}><Btn onClick={reload}>حاول مرة أخرى</Btn></Empty></main>
  if (!boot) return <p className="empty" role="status">جارٍ التحميل…</p>
  const buzz = (p: number | number[]) => has('haptics') && navigator.vibrate?.(p)
  // نبضة واحدة هادئة؛ الوميض المتكرر يؤذي بعض المستخدمين
  const flash = () => { if (!has('flash')) return; const d = document.documentElement; d.removeAttribute('data-flash'); void d.offsetWidth; d.setAttribute('data-flash', ''); setTimeout(() => d.removeAttribute('data-flash'), 1500) }
  const gain = (g: Gain) => {
    if (!g.gained) return
    toast(`+${g.gained} نقطة`); buzz(120); flash(); g.tasks.forEach(t => toast(`أنجزت مهمة: ${t}`))
    const a = levelOf(g.points - g.gained), b = levelOf(g.points), out: Party[] = []
    if (g.goal) out.push({ art: 'sun', title: 'أكملت هدف اليوم', text: 'أحسنت. كل ما تفعله الآن زيادة جميلة.' })
    if (g.gift) out.push({ art: ITEMS[g.gift - 1]?.[1] ?? 'star', title: g.gift <= ITEMS.length ? `وسام جديد: ${ITEMS[g.gift - 1][0]}` : 'هدية اليوم', text: g.gift <= ITEMS.length ? `أنجزت ${GIFT.tasks} مهام اليوم، فأخذت هذا الوسام.` : `أنجزت ${GIFT.tasks} مهام، ونلت ${GIFT.points} نقطة.` })
    if (g.week) out.push({ art: 'trophy', title: 'أتممت تحدي الأسبوع', text: `تعلّمت ${WEEKLY.days} أيام هذا الأسبوع، ونلت ${WEEKLY.points} نقطة.` })
    if (g.chest) out.push({ art: 'gift', title: 'وصلت إلى الصندوق', text: 'أضأت كل مصابيح المحطة. افتح الصندوق من رحلة النور.' })
    if (b.n > a.n) out.push({ art: 'star', level: b.n, title: `مستوى ${b.name}`, text: 'نورك يكبر مع كل آية وكل حرف.' })
    if (g.badges.length) out.push({ art: 'medal', title: g.badges.length > 1 ? 'شارات جديدة' : 'شارة جديدة', text: g.badges.join('، ') })
    if (out.length) { setParty(x => [...x, ...out]); buzz([100, 60, 200]) }
  }
  const log: Ctx['log'] = async (type, ref) => {
    if (u?.role !== 'student') return null
    try {
      const g = await api<Gain>('/progress', 'POST', { type, ref: String(ref) })
      gain(g); return g
    } catch (e: any) { toast(e.message, true); return null }
  }
  return <AppCtx.Provider value={{ ...boot, reload, toast: (t, bad) => { toast(t, bad); if (bad) buzz([60, 60, 60]); flash() }, has, me: me!, log, gain, flash, pop: () => setStar(x => x + 1), size: scale, setSize, setView }}>
    {children}{star > 0 && <div key={star} className="pop" aria-hidden><i><Icon n="check" size={56} /></i></div>}
    {party[0] && <Celebrate key={party.length} p={party[0]} more={party.length - 1} onClose={() => setParty(x => x.slice(1))} />}
    <div className="toasts" ref={box} popover="manual" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast' + (t.bad ? ' bad' : '')}><Icon n={t.bad ? 'alert' : 'check'} />{t.t}</div>)}</div>
  </AppCtx.Provider>
}

/** تحميل بيانات مع حالات الانتظار والخطأ. التكرار ينتظر انتهاء الطلب السابق، فلا تتراكم الطلبات على شبكة بطيئة */
export function useLoad<T = any>(path: string | null, every?: (d?: T) => number, bg?: { current: boolean }) {
  const [data, set] = useState<T | undefined>(() => KEEP.get(path!) as T), [error, setErr] = useState('')
  const cur = useRef(path), last = useRef<T>(undefined), pace = useRef(every); pace.current = every
  const load = useCallback(async () => { if (!path) return; cur.current = path; try { const d = await api<T>(path); if (keeps(path)) KEEP.set(path, d); if (cur.current === path) { last.current = d; set(d); setErr('') } } catch (e: any) { if (cur.current === path) setErr(e.message) } }, [path])
  useEffect(() => {
    let off = false, t: ReturnType<typeof setTimeout>
    set(KEEP.get(path!) as T); const first = load(); if (!pace.current) return
    const next = () => { if (!off) t = setTimeout(async () => { if (!document.hidden || bg?.current) await load(); next() }, pace.current!(last.current)) }
    first.then(next); return () => { off = true; clearTimeout(t) }
  }, [load]) // eslint-disable-line
  return { data, error, load }
}
export function Wait({ q, children }: { q: { data: any; error: string; load: () => void }; children: ReactNode }) {
  if (q.data !== undefined) return <>{children}</>
  if (q.error) return <Empty title="تعذّر التحميل" text={q.error}><Btn onClick={q.load}>حاول مرة أخرى</Btn></Empty>
  return <p className="empty" role="status">جارٍ التحميل…</p>
}
/** يشغّل عملية ويعرض خطأها ويمنع الضغط المكرر */
export function useAct() {
  const { toast } = useApp(), [busy, setBusy] = useState(false)
  return { busy, run: async (f: () => Promise<unknown>, ok?: string) => { if (busy) return false; setBusy(true); try { await f(); if (ok) toast(ok); return true } catch (e: any) { toast(e.message, true); return false } finally { setBusy(false) } } }
}

const ICONS = { addhome: L.SquarePlus, iosshare: L.Share, compass: L.Compass, open: L.ChevronDown, home: L.House, tilawah: L.BookOpen, hifz: L.Brain, noorani: L.Shapes, recite: L.Video, dict: L.BookA, share: L.Share2, enrich: L.Library, live: L.Presentation, sign: L.Hand, aac: L.MessageSquareText, articulation: L.Smile, voice: L.AudioLines, flip: L.FlipVertical2, touch: L.Pointer, moon: L.Moon, palm: L.TreePalm, flower: L.Flower2, lamp: L.Lightbulb, pen: L.PenLine, boat: L.Sailboat, mountain: L.Mountain, crown: L.Crown, minus: L.Minus, contrast: L.Contrast, gift: L.Gift, sun: L.Sun, trophy: L.Trophy, medal: L.Medal, heart: L.Heart, sparkles: L.Sparkles, rocket: L.Rocket, learn: L.LayoutGrid, send: L.Send, captions: L.Captions, achievements: L.Trophy, suggestions: L.Lightbulb,
  'ear-off': L.EarOff, ear: L.Ear, 'mic-off': L.MicOff, hand: L.Hand, 'eye-off': L.EyeOff, eye: L.Eye, glasses: L.Glasses, user: L.User, users: L.Users, check: L.Check, alert: L.TriangleAlert, vibrate: L.Vibrate, x: L.X, play: L.Play, pause: L.Pause, next: L.ArrowLeft, back: L.ArrowRight,
  settings: L.Settings, logout: L.LogOut, star: L.Star, flame: L.Flame, clock: L.Clock, more: L.Menu, speaker: L.Volume2, camera: L.Camera, video: L.Video, 'video-off': L.VideoOff, screen: L.ScreenShare, 'screen-off': L.ScreenShareOff, swap: L.SwitchCamera, mic: L.Mic, stop: L.Square, upload: L.Upload, link: L.Link, wave: L.AudioLines, plus: L.Plus, edit: L.Pencil, trash: L.Trash2, down: L.Download, print: L.Printer, chart: L.ChartColumn, class: L.School, tasks: L.ListChecks, megaphone: L.Megaphone, history: L.History, key: L.KeyRound, content: L.FilePlay, sliders: L.SlidersHorizontal, repeat: L.Repeat, slow: L.Snail, search: L.Search, external: L.ExternalLink, full: L.Maximize, dash: L.LayoutDashboard }
export type IconName = keyof typeof ICONS
export const Icon = ({ n, size = 22 }: { n: string; size?: number }) => { const I = ICONS[n as IconName] ?? L.User; return <I size={size} aria-hidden strokeWidth={1.9} /> }

export function Btn({ kind = '', icon, children, ...p }: { kind?: string; icon?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={'btn ' + kind}>{icon && <Icon n={icon} />}{children}</button>
}
export const Empty = ({ title, text, children, icon = 'content' }: { title: string; text?: string; children?: ReactNode; icon?: string }) => <div className="empty"><Icon n={icon} size={36} /><h3>{title}</h3>{text && <p>{text}</p>}{children}</div>
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Fold = ({ title, icon, open, children }: { title: string; icon?: string; open?: boolean; children: ReactNode }) => <details className="card fold" open={open}><summary>{icon && <Icon n={icon} />}{title}<Icon n="open" size={20} /></summary><div className="stack">{children}</div></details>
/** صف خيارات يُسحب بدل أن يتكدس في أسطر */
export const Chips = ({ list, value, onChange, label }: { list: [string, ReactNode][]; value: string; onChange: (k: string) => void; label: string }) => <div className="chips" role="group" aria-label={label}>{list.map(([k, l]) => <Btn key={k} kind={k === value ? 'on sm' : 'quiet sm'} aria-pressed={k === value} onClick={() => onChange(k)}>{l}</Btn>)}</div>
export const Check = ({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => <label className="check"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{label}{hint && <small>{hint}</small>}</span></label>
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} className="modal" aria-label={title} onCancel={e => { e.preventDefault(); onClose() }}><div className="stack"><div className="row between nowrap"><h2>{title}</h2><Btn kind="quiet sm" onClick={onClose} aria-label="إغلاق"><Icon n="x" /></Btn></div>{children}</div></dialog>
}
/** لكل قسم لونه وأيقونته، ليعرف الطالب أين هو دون قراءة */
export const ZONE: Record<string, { icon: string; label: string; hint: string }> = {
  tilawah: { icon: 'tilawah', label: 'التلاوة', hint: 'اقرأ السور' }, hifz: { icon: 'hifz', label: 'الحفظ', hint: 'احفظ آية آية' }, recite: { icon: 'recite', label: 'التسميع', hint: 'سمّع لمعلمك' },
  noorani: { icon: 'noorani', label: 'النورانية', hint: 'الحروف والحركات' }, voice: { icon: 'voice', label: 'تدريب الصوت', hint: 'درّب صوتك' }, makhraj: { icon: 'articulation', label: 'مخارج الحروف', hint: 'من أين يخرج الحرف؟' },
  sign: { icon: 'sign', label: 'التفسير بالإشارة', hint: 'شاهد وافهم' }, dict: { icon: 'dict', label: 'قاموس الإشارة', hint: 'كلمة وإشارتها' }, say: { icon: 'pen', label: 'اكتب وشاهد', hint: 'جملتك بالإشارة' }, aac: { icon: 'aac', label: 'لوحة التواصل', hint: 'قل ما تريد' },
  live: { icon: 'live', label: 'الحلقات', hint: 'مع معلمك' }, enrich: { icon: 'enrich', label: 'الإثراء', hint: 'نصوص ومقاطع' }, journey: { icon: 'rocket', label: 'رحلة النور', hint: 'أضئ الطريق' }, game: { icon: 'clock', label: 'تحدي الدقيقة', hint: 'العب وتعلّم' }, achievements: { icon: 'achievements', label: 'إنجازي', hint: 'نقاطك وشاراتك' }, suggestions: { icon: 'suggestions', label: 'اقتراحاتي', hint: 'اكتب لنا' },
}
export const useZone = () => { const k = useLocation().pathname.split('/')[1]; return Object.hasOwn(ZONE, k) ? k : '' }
/** أقسام التعلّم مرتبة في مجموعات صغيرة */
export const GROUPS: [string, string[]][] = [['لغة الإشارة', ['sign', 'dict', 'say']], ['القرآن', ['tilawah', 'hifz', 'recite']], ['الحروف والصوت', ['noorani', 'makhraj', 'voice']], ['العب وتعلّم', ['game', 'journey']], ['مع معلمك', ['live', 'enrich']]]
export function Head({ title, text, help, children }: { title: string; text?: string; help?: string; children?: ReactNode }) {
  const z = useZone(), { user } = useApp(), [show, setShow] = useState(false), up = z && !['achievements', 'aac'].includes(z) ? user?.role === 'parent' ? '/' : z === 'suggestions' ? '/profile' : '/learn' : '', navy = !useLocation().pathname.startsWith('/admin')
  return <header className={'head' + (navy ? ' navy' : '')}>{navy && <Rosette />}<div className="htop">{up && navy && <Link className="hbtn" to={up} aria-label="رجوع"><Icon n="back" /></Link>}<div className="htext"><h1>{title}</h1>{text && <p>{text}</p>}</div>{help && <button type="button" className="hbtn" aria-label="كيف تعمل هذه الصفحة؟" aria-expanded={show} onClick={() => setShow(!show)}>؟</button>}</div>{show && <p>{help}</p>}{children && <div className="row">{children}</div>}</header>
}
export const Logo = ({ size = 34 }: { size?: number }) => <svg className="logo" width={size} height={size} viewBox="-20 -20 40 40" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="-12.500" y="-12.500" width="25" height="25" rx="1" /><rect x="-12.500" y="-12.500" width="25" height="25" rx="1" transform="rotate(45)" /><circle r="5" fill="currentColor" stroke="none" /></svg>

export type Surah = (typeof quran)[number]
export const ALL_SURAHS: Surah[] = quran
export function useSurahs() { const s: number[] = JSON.parse(useApp().settings.surahs || '[]'); return s.length ? quran.filter(x => s.includes(x.id)) : quran }
export const surahName = (id: number | string) => quran.find(s => s.id === +id)?.name ?? ''
export const ar = (n: number) => n.toLocaleString('ar-SA', { useGrouping: false })
export const count = (n: number, one: string, two: string, few: string, many: string) => n === 0 ? `0 ${few}` : n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`
export const when = (iso: string) => new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + (iso.length > 10 ? 'Z' : '')).toLocaleString('ar-SA-u-ca-gregory-nu-latn', iso.length > 10 ? { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'long' })
export const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }

export function speak(text: string) {
  if (!('speechSynthesis' in window)) return false
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = .9
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('ar')); if (v) u.voice = v
  speechSynthesis.speak(u); return true
}
/** تسجيلات المتصفح تأتي بلا مدة، فلا يعمل شريط التقديم. القفز إلى النهاية يجعله يحسبها */
const fixLength = (e: React.SyntheticEvent<HTMLMediaElement>) => { const m = e.currentTarget; if (m.duration !== Infinity) return; const back = () => { if (m.duration === Infinity) return; m.removeEventListener('durationchange', back); m.currentTime = 0 }; m.addEventListener('durationchange', back); m.currentTime = 1e7 }
/** مقطع يعمل داخل المنصة دائمًا: ملف مرفوع، أو منصة خارجية في إطار لا يفتح نوافذ ولا ينقل الصفحة */
export function Video({ url, title, captions, vref }: { url: string; title: string; captions?: string; vref?: RefObject<HTMLMediaElement | null> }) {
  const m = resolveMedia(url), own = useRef<HTMLMediaElement>(null), v = (vref ?? own) as RefObject<any>, [rate, setRate] = useState(1), [loop, setLoop] = useState(false), tuned = useApp().has('clarity')
  // التهيئة لملفات المنصة فقط؛ الملف الخارجي قد يمنعها فينقطع صوته
  const tune = tuned && m?.src.startsWith('/api/') ? (e: React.SyntheticEvent<HTMLMediaElement>) => route(e.currentTarget) : undefined
  if (!m) return <p className="notice bad"><Icon n="alert" />لا يمكن عرض هذا المقطع داخل المنصة. أخبر معلمك.</p>
  if (m.kind === 'image') return <img src={m.src} alt={title} style={{ maxWidth: '100%', display: 'block', marginInline: 'auto' }} />
  if (m.kind === 'audio') return <audio ref={v} onPlay={tune} onLoadedMetadata={fixLength} src={m.src} controls controlsList="nodownload" preload="none" aria-label={title} style={{ width: '100%' }} />
  if (m.kind === 'frame') return <iframe className="video" title={title} src={m.src} sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
  return <div className="stack tight"><video ref={v} onPlay={tune} onLoadedMetadata={fixLength} className="video" src={m.src} controls playsInline preload="metadata" loop={loop} controlsList="nodownload" aria-label={title}>{captions && <track kind="captions" srcLang="ar" label="العربية" src={captions} default />}</video>
    <div className="row" role="group" aria-label="سرعة المقطع">{[[.5, 'أبطأ'], [.75, 'بطيء'], [1, 'عادي']].map(([r, l]) => <Btn key={r} kind={rate === r ? 'on sm' : 'quiet sm'} aria-pressed={rate === r} onClick={() => { setRate(r as number); v.current!.playbackRate = r as number }}>{l}</Btn>)}<Btn kind={loop ? 'on sm' : 'quiet sm'} icon="repeat" aria-pressed={loop} onClick={() => setLoop(!loop)}>كرّر</Btn></div></div>
}

/** تسجيل صوت أو فيديو. الملف يبقى في الجهاز ما لم يُرفع صراحةً */
const TYPES = { video: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm'], audio: ['audio/mp4;codecs=mp4a.40.2', 'audio/webm', 'audio/mp4'] }
export function useRecorder(onDone: (b: Blob) => void, o: { video?: boolean; audio?: boolean; max?: number; preview?: RefObject<HTMLVideoElement | null> } = {}) {
  const { toast } = useApp(), rec = useRef<MediaRecorder | null>(null), st = useRef<MediaStream | null>(null), dead = useRef(false), done = useRef(onDone), [on, setOn] = useState(false), [ready, setReady] = useState(false), [secs, setSecs] = useState(0), max = o.max ?? 20
  done.current = onDone
  const free = () => { st.current?.getTracks().forEach(t => t.stop()); st.current = null }, close = () => { free(); setReady(false) }
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop() }
  useEffect(() => { dead.current = false; return () => { dead.current = true; free() } }, [])
  useEffect(() => { if (!on) return; const t0 = Date.now(), t = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); setSecs(s); if (s >= max) stop() }, 250); return () => clearInterval(t) }, [on, max])
  const open = async (video = !!o.video) => {
    try {
      const s = await capture({ audio: !video || o.audio !== false, video: video && { facingMode: 'user', width: { ideal: 960 }, frameRate: { ideal: 30 } } })
      if (dead.current) { s.getTracks().forEach(t => t.stop()); return false }
      free(); st.current = s; setSecs(0); setReady(true); if (o.preview?.current) o.preview.current.srcObject = s; return true
    } catch (e) { toast(refused(e, video ? 'الكاميرا' : 'الميكروفون'), true); return false }
  }
  const go = () => {
    const s = st.current; if (!s) return
    const kind = s.getVideoTracks().length ? 'video' : 'audio', type = TYPES[kind].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 1_800_000 }), parts: Blob[] = []
    r.ondataavailable = e => parts.push(e.data); r.onstop = () => { free(); if (dead.current) return; setOn(false); setReady(false); done.current(new Blob(parts, { type: r.mimeType.split(';')[0] })) }
    rec.current = r; r.start(1000); setOn(true)
  }
  return { on, ready, secs, stream: st.current ?? undefined, open, go, close, start: async () => { if (await open()) go() }, stop }
}
/** رفع مجزّأ حتى 500 ميجابايت */
export async function upload(file: Blob & { name?: string }, onProgress: (p: number) => void = () => {}, priv = false) {
  const ext = /\.(\w+)$/.exec(file.name ?? '')?.[1].toLowerCase(), type = UPLOAD_TYPES[file.type] ? file.type : Object.entries(UPLOAD_TYPES).find(x => x[1] === ext)?.[0]
  if (!type) throw new Error('نوع الملف غير مدعوم. ارفع MP4 أو WebM أو MOV أو MP3 أو M4A أو صورة.')
  if (file.size > MAX_UPLOAD) throw new Error('الملف أكبر من 500 ميجابايت.')
  const m = await api('/upload', 'POST', { name: file.name ?? 'تسجيل', type, size: file.size, private: priv }), parts: unknown[] = []
  try {
    for (let i = 0; i * PART < file.size; i++) {
      const blob = file.slice(i * PART, (i + 1) * PART)
      parts.push(await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', `/api/upload/${m.id}/${i + 1}`); x.upload.onprogress = e => onProgress((i * PART + e.loaded) / file.size); x.onload = () => { try { const j = JSON.parse(x.responseText); x.status === 200 ? ok(j) : no(new Error(j.error)) } catch { no(new Error('تعذّر الرفع. حاول مرة أخرى.')) } }; x.onerror = () => no(new Error('انقطع الرفع. تأكد من الإنترنت ثم حاول مرة أخرى.')); x.send(blob) }))
    }
    return (await api(`/upload/${m.id}/done`, 'POST', { parts })).url as string
  } catch (e) { api('/upload/' + m.id, 'DELETE').catch(() => {}); throw e }
}
