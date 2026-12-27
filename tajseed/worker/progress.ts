import { AYAHS, DAILY, EVENTS, LETTERS, type EventType } from '../shared/config'
import { type C, type User, need, settings, today } from './lib'

/** المحتوى الموجّه لاحتياج معيّن، أو للجميع إن كانت القائمة فارغة */
export const forNeed = (col: string) => `(${col}='[]' OR EXISTS (SELECT 1 FROM json_each(${col}) WHERE json_each.value=?))`

export async function streak(c: C, uid: number) {
  const { results } = await c.env.DB.prepare('SELECT DISTINCT day FROM events WHERE user_id=? ORDER BY day DESC LIMIT 400').bind(uid).all<{ day: string }>()
  const days = new Set(results.map(r => r.day))
  let i = days.has(today()) ? 0 : -1, n = 0
  while (days.has(today(i))) { n++; i-- }
  return n
}

async function validRef(c: C, u: User, type: EventType, ref: string) {
  const db = c.env.DB
  if (type === 'read') return !!AYAHS[+ref] && String(+ref) === ref
  if (type === 'review' || type === 'ayah') { const m = /^([1-9]\d{0,2}):([1-9]\d?)$/.exec(ref); return !!m && +m[2] <= (AYAHS[+m[1]] ?? 0) }
  if (type === 'letter' || type === 'voice') return LETTERS.includes(ref)
  if (type === 'recite') return true // يُسجَّل من مراجعة المعلم فقط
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
     FROM tasks t WHERE t.active=1 AND ${forNeed('t.needs').replace('?', '?3')} ORDER BY t.sort,t.id`).bind(u.id, today(), u.need).all<any>()
  return results
}

export async function record(c: C, u: User, type: EventType, ref: string) {
  need(type in EVENTS && await validRef(c, u, type, ref), 'لا يمكن تسجيل هذا التقدّم.')
  const db = c.env.DB, day = today(), pts = Number((await settings(c))['pt_' + type] ?? 0)
  const add = (t: string, r: string, key: string, p: number) =>
    db.prepare('INSERT OR IGNORE INTO events (user_id,type,ref,dkey,points,day) VALUES (?,?,?,?,?,?)').bind(u.id, t, r, key, p, day)
  const first = await add(type, ref, DAILY.includes(type) ? day : '', pts).run()
  const out = { gained: 0, tasks: [] as string[], badges: [] as string[] }
  if (!first.meta.changes) return out
  out.gained = pts
  for (const t of await dailyTasks(c, u)) if (t.done >= t.target && (await add('task', String(t.id), day, t.points).run()).meta.changes) { out.gained += t.points; out.tasks.push(t.title) }
  for (const b of (await badgeList(c, u.id)).badges) if (!b.earned && b.value >= b.threshold && (await add('badge', String(b.id), '', b.points).run()).meta.changes) { out.gained += b.points; out.badges.push(b.title) }
  return out
}

