import { AYAHS, EVENT_FEATURE, type Feature, DAILY, EVENTS, GIFT, LETTERS, WEEKLY, type EventType, goalOf, JOURNEY, journeyOf } from '../shared/config'
import { type C, type User, need, settings, today, weekStart } from './lib'

/** المحتوى الموجّه لاحتياج معيّن، أو للجميع إن كانت القائمة فارغة */
export const forNeed = (col: string) => `(${col}='[]' OR EXISTS (SELECT 1 FROM json_each(${col}) WHERE json_each.value=?))`

/** أدوات نوع الطالب */
export const typeFeatures = async (c: C, u: User): Promise<Feature[]> => JSON.parse((await c.env.DB.prepare('SELECT features FROM needs WHERE key=?').bind(u.need).first<{ features: string }>())?.features ?? '[]')
export const allows = async (c: C, u: User, f?: Feature) => !f || (await typeFeatures(c, u)).includes(f)

export async function streak(c: C, uid: number) {
  const { results } = await c.env.DB.prepare('SELECT DISTINCT day FROM events WHERE user_id=? ORDER BY day DESC LIMIT 400').bind(uid).all<{ day: string }>()
  const days = new Set(results.map(r => r.day))
  // يوم راحة واحد كل أسبوع لا يقطع السلسلة، فالطالب قد يمرض أو يتعب
  let i = days.has(today()) ? 0 : -1, n = 0, since = 7
  for (;; i--, since++) { if (days.has(today(i))) n++; else if (since >= 7 && days.has(today(i - 1))) since = -1; else break }
  return n
}

async function validRef(c: C, u: User, type: EventType, ref: string) {
  const db = c.env.DB
  if (!await allows(c, u, EVENT_FEATURE[type])) return false
  if (type === 'read') return !!AYAHS[+ref] && String(+ref) === ref
  if (type === 'review' || type === 'ayah') { const m = /^([1-9]\d{0,2}):([1-9]\d?)$/.exec(ref); return !!m && +m[2] <= (AYAHS[+m[1]] ?? 0) }
  if (type === 'letter' || type === 'voice') return LETTERS.includes(ref)
  if (type === 'recite' || type === 'game') return true // يُسجَّلان من مسارهما فقط
  if (type === 'lesson' || type === 'sign' || type === 'word') return !!await db.prepare(`SELECT 1 FROM content WHERE id=? AND module=? AND published=1 AND ${forNeed('needs')}`).bind(ref, type === 'lesson' ? 'noorani' : type === 'word' ? 'dict' : 'sign', u.need).first()
  return !!await db.prepare(`SELECT 1 FROM live WHERE id=? AND status='live' AND (class_id IS NULL OR class_id=?)`).bind(ref, u.class_id).first()
}

export async function metrics(c: C, uid: number) {
  const { results } = await c.env.DB.prepare('SELECT type, COUNT(*) n, SUM(points) p FROM events WHERE user_id=? GROUP BY type').bind(uid).all<{ type: string; n: number; p: number }>()
  const m: Record<string, number> = { points: 0 }
  for (const r of results) { m[r.type] = r.n; m.points += r.p }
  m.streak = await streak(c, uid)
  return m
}
async function badgeValue(c: C, uid: number, metric: string, m: Record<string, number>) {
  if (!metric.startsWith('surah:')) return m[metric] ?? 0
  const s = +metric.slice(6)
  const r = await c.env.DB.prepare(`SELECT COUNT(*) n FROM events WHERE user_id=? AND type='ayah' AND ref LIKE ?`).bind(uid, `${s}:%`).first<{ n: number }>()
  return AYAHS[s] && r!.n >= AYAHS[s] ? 1 : 0
}
export async function badgeList(c: C, uid: number) {
  const m = await metrics(c, uid)
  const [b, got] = await c.env.DB.batch<any>([
    c.env.DB.prepare('SELECT * FROM badges WHERE active=1 ORDER BY sort,id'),
    c.env.DB.prepare(`SELECT ref,day FROM events WHERE user_id=? AND type='badge'`).bind(uid)])
  const owned = new Map(got.results.map(r => [r.ref, r.day]))
  return { metrics: m, badges: await Promise.all(b.results.map(async x => ({ ...x, value: await badgeValue(c, uid, x.metric, m), earned: owned.get(String(x.id)) ?? null }))) }
}
export async function dailyTasks(c: C, u: User) {
  const { results } = await c.env.DB.prepare(
    `SELECT t.id,t.title,t.event_type,t.target,t.points,(SELECT COUNT(*) FROM events e WHERE e.user_id=?1 AND e.type=t.event_type AND e.day=?2) done
     FROM tasks t WHERE t.active=1 AND ${forNeed('t.needs').replace('?', '?3')}
       AND (t.event_type NOT IN ('sign','word') OR EXISTS (SELECT 1 FROM content WHERE module=CASE t.event_type WHEN 'sign' THEN 'sign' ELSE 'dict' END AND published=1 AND ${forNeed('content.needs').replace('?', '?3')})) ORDER BY t.sort,t.id`).bind(u.id, today(), u.need).all<any>(), own = await typeFeatures(c, u)
  return results.filter(t => !EVENT_FEATURE[t.event_type] || own.includes(EVENT_FEATURE[t.event_type]))
}

export async function record(c: C, u: User, type: EventType, ref: string) {
  need(type in EVENTS && await validRef(c, u, type, ref), 'لا يمكن تسجيل هذا التقدّم.')
  const db = c.env.DB, day = today(), pts = Number((await settings(c))['pt_' + type] ?? 0)
  const add = (t: string, r: string, key: string, p: number) =>
    db.prepare('INSERT OR IGNORE INTO events (user_id,type,ref,dkey,points,day) VALUES (?,?,?,?,?,?)').bind(u.id, t, r, key, p, day)
  const first = await add(type, ref, DAILY.includes(type) ? day : '', pts).run()
  const out = { gained: 0, tasks: [] as string[], badges: [] as string[], points: 0, gift: 0, goal: false, week: false, chest: false }
  if (!first.meta.changes) return out
  out.gained = pts
  const before = (await metrics(c, u.id)).task ?? 0
  const bonus = async (t: string, r: string, key: string, p: number) => { const ok = !!(await add(t, r, key, p).run()).meta.changes; if (ok) out.gained += p; return ok }
  const tasks = await dailyTasks(c, u)
  for (const t of tasks) if (t.done >= t.target && await bonus('task', String(t.id), day, t.points)) out.tasks.push(t.title)
  for (const t of await assigned(c, u.id)) if (!t.done_day && t.done >= t.target && (await db.prepare('UPDATE assigned SET done_day=? WHERE id=? AND done_day IS NULL').bind(day, t.id).run()).meta.changes && await bonus('task', 'a' + t.id, '', t.points)) out.tasks.push(t.title)
  const gift = tasks.length > 0 && tasks.filter(t => t.done >= t.target).length >= Math.min(GIFT.tasks, tasks.length) && await bonus('gift', 'day', day, GIFT.points)
  out.gift = gift ? 1 : 0
  const from = weekStart(), active = await db.prepare('SELECT COUNT(DISTINCT day) n FROM events WHERE user_id=? AND day>=?').bind(u.id, from).first<{ n: number }>()
  if (active!.n >= WEEKLY.days) out.week = await bonus('week', from, '', WEEKLY.points)
  const list = await badgeList(c, u.id)
  for (const b of list.badges) if (!b.earned && b.value >= b.threshold && await bonus('badge', String(b.id), '', b.points)) out.badges.push(b.title)
  const steps = before + out.tasks.length
  if (Math.floor(steps / JOURNEY.step) > Math.floor(before / JOURNEY.step)) out.chest = true
  return totals(c, u, out)
}
/** يفتح صندوق المحطة الحالية مرة واحدة */
export async function openChest(c: C, u: User) {
  const j = journeyOf(await metrics(c, u.id)); need(j.ready, 'أكمل مهامك لتصل إلى الصندوق.')
  const r = await c.env.DB.prepare("INSERT OR IGNORE INTO events (user_id,type,ref,points,day) VALUES (?,'chest',?,?,?)").bind(u.id, String(j.stage), JOURNEY.points, today()).run()
  return totals(c, u, { gained: r.meta.changes ? JOURNEY.points : 0, tasks: [], badges: [], points: 0, gift: 0, goal: false, week: false, chest: false })
}
type Out = { gained: number; tasks: string[]; badges: string[]; points: number; gift: number | boolean; goal: boolean; week: boolean; chest: boolean }
async function totals(c: C, u: User, out: Out) {
  const db = c.env.DB, day = today(), gift = !!out.gift
  const now = await db.prepare(`SELECT SUM(points) all_,SUM(CASE WHEN day=? THEN points ELSE 0 END) day_,SUM(type='gift') gifts FROM events WHERE user_id=?`).bind(day, u.id).first<{ all_: number; day_: number; gifts: number }>(), goal = goalOf(JSON.parse(u.prefs))
  out.points = now!.all_; out.gift = gift ? now!.gifts : 0; out.goal = now!.day_ >= goal && now!.day_ - out.gained < goal
  return out
}
/** المهام الخاصة: المفتوحة، وما أُنجز اليوم */
export async function assigned(c: C, uid: number) {
  return (await c.env.DB.prepare(`SELECT a.id,a.title,a.event_type,a.target,a.points,a.done_day,t.name teacher,(SELECT COUNT(*) FROM events e WHERE e.user_id=a.student_id AND e.type=a.event_type AND e.created_at>=a.created_at) done FROM assigned a LEFT JOIN users t ON t.id=a.teacher_id WHERE a.student_id=? AND (a.done_day IS NULL OR a.done_day=?) ORDER BY a.id`).bind(uid, today()).all<any>()).results
}
