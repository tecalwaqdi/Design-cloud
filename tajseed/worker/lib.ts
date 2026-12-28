import type { Context } from 'hono'
export type User = { id: number; email: string; name: string; role: 'student' | 'teacher' | 'admin' | 'parent'; status: string; need: string; prefs: string; grade: string; class_id: number | null; must_change: number }
export type Env = { Bindings: { DB: D1Database; MEDIA?: R2Bucket; SETUP_KEY?: string; TURN_KEY_ID?: string; TURN_KEY_API_TOKEN?: string }; Variables: { user: User } }
export type C = Context<Env>

export const isStaff = (u: User) => u.role === 'teacher' || u.role === 'admin'
/** شرط SQL: الطلاب الذين يحق لصاحب الطلب رؤيتهم */
export const visible = (c: C, a = 'u') => {
  const { role, id } = c.get('user')
  return role === 'admin' ? '1=1' : role === 'teacher' ? `${a}.class_id IN (SELECT id FROM classes WHERE teacher_id=${id})` : role === 'parent' ? `${a}.id IN (SELECT student_id FROM guardians WHERE parent_id=${id})` : `${a}.id=${id}`
}

export class Fail extends Error { constructor(public status: 400 | 401 | 403 | 404 | 409 | 429, message: string) { super(message) } }
export const need = (ok: unknown, msg: string, status: Fail['status'] = 400) => { if (!ok) throw new Fail(status, msg) }

const enc = new TextEncoder()
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const ITER = 100_000 // الحد الأعلى المسموح في Workers

async function derive(pw: string, salt: Uint8Array) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITER }, k, 256))
}
export async function hashPw(pw: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `${b64(salt)}.${b64(await derive(pw, salt))}`
}
export async function checkPw(pw: string, stored: string) {
  const [s, h] = stored.split('.')
  const a = await derive(pw, unb64(s)), b = unb64(h)
  let d = a.length ^ b.length
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]
  return d === 0
}
/** يُستخدم عند غياب الحساب حتى لا يكشف زمن الرد وجوده */
export const DUMMY = `${b64(new Uint8Array(16))}.${b64(new Uint8Array(32))}`
export const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' })[c]!)
export const sha = async (s: string) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)))
export function tempPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'
  return [...crypto.getRandomValues(new Uint8Array(10))].map(x => abc[x % abc.length]).join('')
}

/** يحجز محاولة، ويرفض عند تجاوز الحد */
export async function throttle(c: C, key: string, max: number, seconds: number) {
  const now = Math.floor(Date.now() / 1000)
  const r = await c.env.DB.prepare(
    `INSERT INTO throttle (key,count,reset_at) VALUES (?1,1,?2)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN reset_at < ?3 THEN 1 ELSE count+1 END, reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
     RETURNING count`).bind(key, now + seconds, now).first<{ count: number }>()
  need(r!.count <= max, 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.', 429)
}

/** اليوم بتوقيت السعودية */
export const today = (offset = 0) => new Date(Date.now() + 3 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10)

export const str = (v: unknown, label: string, max = 200, required = true) => {
  const s = typeof v === 'string' ? v.trim() : ''
  need(!required || s, `اكتب ${label}.`); need(s.length <= max, `${label}: النص أطول من ${max} حرفًا.`)
  return s
}
export const int = (v: unknown, label: string, min: number, max: number) => {
  const n = Number(v); need(v !== '' && v !== null && Number.isInteger(n) && n >= min && n <= max, `${label}: اكتب رقمًا بين ${min} و${max}.`)
  return n
}
export const httpsUrl = (v: unknown, required = false) => {
  const s = str(v, 'الرابط', 500, required); if (!s) return ''
  let ok = false; try { ok = new URL(s).protocol === 'https:' } catch { /* غير صالح */ }
  need(ok, 'الرابط يجب أن يبدأ بـ https://'); return s
}
export const email = (v: unknown) => { const s = str(v, 'البريد الإلكتروني', 120).toLowerCase(); need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s), 'البريد الإلكتروني غير صحيح.'); return s }
export const password = (v: unknown) => { const s = typeof v === 'string' ? v : ''; need(s.length >= 8 && s.length <= 128, 'كلمة المرور يجب ألا تقل عن 8 أحرف.'); return s }

/** الإعدادات وأنواع الطلاب تُقرأ مع كل ضغطة ونادرًا ما تتغيّر، فتُحفظ في الخادم ثوانيَ قليلة */
type Conf = { settings: Record<string, string>; needs: any[] }
let kept: { at: number; v: Conf } | null = null
export const forget = () => { kept = null }
export async function conf(c: C, now = false): Promise<Conf> {
  if (now || !kept || Date.now() - kept.at > 10_000) {
    const v = c.env.DB.batch<any>([c.env.DB.prepare('SELECT key,value FROM settings'), c.env.DB.prepare('SELECT * FROM needs ORDER BY sort')])
      .then(([s, n]) => ({ settings: Object.fromEntries(s.results.map(r => [r.key, r.value])), needs: n.results }))
    // تُنتظر داخل الطلب نفسه؛ لا يُشارك طلب آخر وعدًا لم يكتمل
    return v.then(x => { kept = { at: Date.now(), v: x }; return x })
  }
  return kept.v
}
export const settings = async (c: C, now = false) => (await conf(c, now)).settings
export const audit = (c: C, action: string, target = '') =>
  c.env.DB.prepare('INSERT INTO audit (user_id,action,target) VALUES (?,?,?)').bind(c.get('user').id, action, target.slice(0, 200)).run()
export async function body(c: { req: { json: () => Promise<unknown> } }): Promise<any> {
  const b = await c.req.json(); need(b && typeof b === 'object' && !Array.isArray(b), 'الطلب غير صالح.'); return b
}
/** بداية الأسبوع: الأحد */
export const weekStart = (o = 0) => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - d.getUTCDay() + o * 7); return d.toISOString().slice(0, 10) }
export const plus = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)
