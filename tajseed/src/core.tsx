import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Feature, Module } from '../shared/config'
import quran from '../shared/quran.json'
import * as L from 'lucide-react'

export type Need = { key: string; label: string; description: string; icon: string; modules: Module[]; features: Feature[]; enabled: number }
export type User = { id: number; name: string; email: string; role: 'student' | 'teacher' | 'admin'; need: string; prefs: { features?: Partial<Record<Feature, boolean>> }; grade: string; class_id: number | null; must_change: boolean }
export type Boot = { settings: Record<string, string>; user: User | null; needs: Need[]; news: { id: number; title: string; body: string }[]; needsSetup: boolean }
export type Content = { id: number; title: string; body: string; data: string; url: string; ref: string }
export type Gain = { gained: number; tasks: string[]; badges: string[] }

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  try { r = await fetch('/api' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }) }
  catch { throw new Error('تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة أخرى.') }
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'حدث خطأ. حاول مرة أخرى.')
  return j
}

type Ctx = Boot & { reload: () => Promise<void>; toast: (t: string, bad?: boolean) => void; has: (f: Feature) => boolean; me: Need; log: (type: string, ref: string | number) => Promise<Gain | null> }
const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

export function Provider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<Boot>(), [err, setErr] = useState(''), [toasts, setToasts] = useState<{ id: number; t: string; bad?: boolean }[]>([])
  const n = useRef(0)
  const reload = useCallback(async () => { try { setBoot(await api<Boot>('/boot')); setErr('') } catch (e: any) { setErr(e.message) } }, [])
  useEffect(() => { reload() }, [reload])
  const toast = useCallback((t: string, bad?: boolean) => { const id = ++n.current; setToasts(x => [...x.slice(-2), { id, t, bad }]); setTimeout(() => setToasts(x => x.filter(y => y.id !== id)), 5000) }, [])
  const u = boot?.user, me = boot && (boot.needs.find(x => x.key === (u?.need ?? 'none')) ?? boot.needs[0])
  const has = (f: Feature) => !!me && (u?.prefs.features?.[f] ?? me.features.includes(f))
  const contrast = has('highContrast'), big = has('bigText'), color = boot?.settings.color, name = boot?.settings.name
  useEffect(() => {
    const d = document.documentElement
    d.toggleAttribute('data-contrast', contrast); d.toggleAttribute('data-big', big)
    if (color) d.style.setProperty('--brand', color); if (name) document.title = name
  }, [contrast, big, color, name])
  if (err && !boot) return <main className="public"><Empty title="تعذّر فتح المنصة" text={err}><Btn onClick={reload}>حاول مرة أخرى</Btn></Empty></main>
  if (!boot) return <p className="empty" role="status">جارٍ التحميل…</p>
  const buzz = (p: number | number[]) => has('haptics') && navigator.vibrate?.(p)
  const log: Ctx['log'] = async (type, ref) => {
    if (u?.role !== 'student') return null
    try {
      const g = await api<Gain>('/progress', 'POST', { type, ref: String(ref) })
      if (g.gained) { toast(`+${g.gained} نقطة`); buzz(120) }
      g.tasks.forEach(t => toast(`أنجزت مهمة: ${t}`)); g.badges.forEach(b => { toast(`شارة جديدة: ${b}`); buzz([100, 60, 200]) })
      return g
    } catch (e: any) { toast(e.message, true); return null }
  }
  return <AppCtx.Provider value={{ ...boot, reload, toast: (t, bad) => { toast(t, bad); if (bad) buzz([60, 60, 60]) }, has, me: me!, log }}>
    {children}
    <div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast' + (t.bad ? ' bad' : '')}><Icon n={t.bad ? 'alert' : 'check'} />{t.t}</div>)}</div>
  </AppCtx.Provider>
}

/** تحميل بيانات مع حالات الانتظار والخطأ */
export function useLoad<T = any>(path: string | null, every = 0) {
  const [data, set] = useState<T>(), [error, setErr] = useState('')
  const cur = useRef(path)
  const load = useCallback(async () => { if (!path) return; cur.current = path; try { const d = await api<T>(path); if (cur.current === path) { set(d); setErr('') } } catch (e: any) { if (cur.current === path) setErr(e.message) } }, [path])
  useEffect(() => { set(undefined); load(); if (!every) return; const t = setInterval(() => { if (!document.hidden) load() }, every); return () => clearInterval(t) }, [load, every])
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

const ICONS = { home: L.House, tilawah: L.BookOpen, hifz: L.Brain, noorani: L.Shapes, enrich: L.Library, live: L.Presentation, sign: L.Hand, aac: L.MessageSquareText, articulation: L.Smile, achievements: L.Trophy, suggestions: L.Lightbulb,
  'ear-off': L.EarOff, ear: L.Ear, 'mic-off': L.MicOff, hand: L.Hand, 'eye-off': L.EyeOff, eye: L.Eye, glasses: L.Glasses, user: L.User, users: L.Users, check: L.Check, alert: L.TriangleAlert, vibrate: L.Vibrate, x: L.X, play: L.Play, pause: L.Pause, next: L.ArrowLeft, back: L.ArrowRight,
  settings: L.Settings, logout: L.LogOut, star: L.Star, flame: L.Flame, clock: L.Clock, more: L.Menu, speaker: L.Volume2, camera: L.Camera, plus: L.Plus, edit: L.Pencil, trash: L.Trash2, down: L.Download, print: L.Printer, chart: L.ChartColumn, class: L.School, tasks: L.ListChecks, megaphone: L.Megaphone, history: L.History, key: L.KeyRound, content: L.FilePlay, sliders: L.SlidersHorizontal, repeat: L.Repeat, slow: L.Snail, search: L.Search, external: L.ExternalLink, full: L.Maximize, dash: L.LayoutDashboard }
export type IconName = keyof typeof ICONS
export const Icon = ({ n, size = 22 }: { n: string; size?: number }) => { const I = ICONS[n as IconName] ?? L.User; return <I size={size} aria-hidden strokeWidth={2.2} /> }

export function Btn({ kind = '', icon, children, ...p }: { kind?: string; icon?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={'btn ' + kind}>{icon && <Icon n={icon} />}{children}</button>
}
export const Empty = ({ title, text, children, icon = 'content' }: { title: string; text?: string; children?: ReactNode; icon?: string }) => <div className="empty"><Icon n={icon} size={36} /><h3>{title}</h3>{text && <p>{text}</p>}{children}</div>
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Check = ({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => <label className="check"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{label}{hint && <small>{hint}</small>}</span></label>
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} className="modal" aria-label={title} onCancel={e => { e.preventDefault(); onClose() }}><div className="stack"><div className="row between"><h2>{title}</h2><Btn kind="quiet sm" onClick={onClose} aria-label="إغلاق"><Icon n="x" /></Btn></div>{children}</div></dialog>
}
export const Head = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => <header className="head"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children}</header>
export const Logo = ({ size = 40 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden><g fill="var(--brand)"><rect x="8" y="8" width="32" height="32" rx="3" /><rect x="8" y="8" width="32" height="32" rx="3" transform="rotate(45 24 24)" /></g><path d="M12 24c4-6 8-8.5 12-8.5S32 18 36 24c-4 6-8 8.5-12 8.5S16 30 12 24Z" fill="var(--brand-ink)" /><circle cx="24" cy="24" r="5" fill="#F2A71B" stroke="var(--brand)" /></svg>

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
export function Video({ url, title }: { url: string; title: string }) {
  let yt = ''
  try { const u = new URL(url); if (u.hostname === 'youtu.be') yt = u.pathname.slice(1); else if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) yt = u.searchParams.get('v') ?? /\/(?:embed|shorts)\/([\w-]+)/.exec(u.pathname)?.[1] ?? '' } catch { return null }
  if (/^[\w-]{6,20}$/.test(yt)) return <iframe className="video" title={title} src={`https://www.youtube-nocookie.com/embed/${yt}?cc_load_policy=1&rel=0`} allow="fullscreen; encrypted-media" allowFullScreen loading="lazy" />
  if (/\.(mp4|webm|mov|m4v)$/i.test(new URL(url).pathname)) return <video className="video" src={url} controls playsInline preload="metadata" aria-label={title} />
  return <a className="btn quiet" href={url} target="_blank" rel="noreferrer"><Icon n="external" />فتح المقطع: {title}</a>
}
