import { Hono } from 'hono'
import { CHEERS } from '../shared/config'
import { type C, type Env, type User, body, need, str, tempPassword, throttle, plus, today, visible, weekStart } from './lib'
import { dailyTasks, metrics } from './progress'

/** بطاقة تشجيع من معلم أو ولي أمر. تحقق من الصلاحية قبل الاستدعاء */
export async function sendCheer(c: C) {
  const b = await body(c), u = c.get('user'); need(Object.hasOwn(CHEERS, String(b.kind)), 'اختر البطاقة.')
  await throttle(c, 'cheer:' + u.id, 200, 86400)
  await c.env.DB.prepare('INSERT INTO cheers (student_id,from_id,kind,note) VALUES (?,?,?,?)').bind(Number(c.req.param('id')), u.id, b.kind, str(b.note, 'الرسالة', 150, false)).run()
  return c.json({ ok: true })
}
const now = () => Math.floor(Date.now() / 1000)

/* ——— من جهة الطالب ——— */
export const guardians = new Hono<Env>()
guardians.use(async (c, next) => { need(c.get('user').role === 'student', 'هذه الصفحة للطالب.', 403); await next() })
guardians.get('/', async c => c.json((await c.env.DB.prepare('SELECT u.id,u.name,g.created_at FROM guardians g JOIN users u ON u.id=g.parent_id WHERE g.student_id=? ORDER BY g.created_at').bind(c.get('user').id).all()).results))
/** رمز يُستعمل مرة واحدة خلال ثلاثة أيام، والجديد يلغي القديم */
guardians.post('/code', async c => {
  const u = c.get('user'), code = tempPassword().slice(0, 8), exp = now() + 3 * 86400; await throttle(c, 'gcode:' + u.id, 20, 3600)
  await c.env.DB.prepare('INSERT INTO link_codes (student_id,code,expires_at) VALUES (?1,?2,?3) ON CONFLICT(student_id) DO UPDATE SET code=?2,expires_at=?3').bind(u.id, code, exp).run()
  return c.json({ code })
})
guardians.delete('/:id', async c => { await c.env.DB.prepare('DELETE FROM guardians WHERE student_id=? AND parent_id=?').bind(c.get('user').id, c.req.param('id')).run(); return c.json({ ok: true }) })

/* ——— من جهة ولي الأمر ——— */
export const family = new Hono<Env>()
family.use(async (c, next) => { need(c.get('user').role === 'parent', 'هذه الصفحة لولي الأمر.', 403); await next() })
async function week(c: C, id: number, start: string) {
  const { results } = await c.env.DB.prepare('SELECT type,day,COUNT(*) n,SUM(points) p FROM events WHERE user_id=? AND day BETWEEN ? AND ? GROUP BY type,day').bind(id, start, plus(start, 6)).all<{ type: string; day: string; n: number; p: number }>()
  const types: Record<string, number> = {}, days = new Set<string>(); let points = 0
  for (const r of results) { types[r.type] = (types[r.type] ?? 0) + r.n; days.add(r.day); points += r.p }
  return { types, days: [...days], points }
}
family.get('/children', async c => {
  const { results } = await c.env.DB.prepare(`SELECT u.id,u.name,u.need,u.grade,k.name class_name FROM users u LEFT JOIN classes k ON k.id=u.class_id WHERE u.role='student' AND ${visible(c)} ORDER BY u.name`).all<any>()
  return c.json(await Promise.all(results.map(async s => ({ ...s, week: await week(c, s.id, weekStart()), today: today() }))))
})
family.post('/link', async c => {
  const u = c.get('user'); await throttle(c, 'link:' + u.id, 10, 3600)
  const code = str((await body(c)).code, 'رمز المتابعة', 20).toLowerCase()
  const r = await c.env.DB.prepare('DELETE FROM link_codes WHERE code=? AND expires_at>? RETURNING student_id').bind(code, now()).first<{ student_id: number }>()
  need(r, 'الرمز غير صحيح أو انتهت مدته. اطلب رمزًا جديدًا من حساب الطالب.')
  await c.env.DB.prepare('INSERT OR IGNORE INTO guardians (parent_id,student_id) VALUES (?,?)').bind(u.id, r!.student_id).run()
  return c.json({ id: r!.student_id })
})
family.get('/children/:id', async c => {
  const s = await c.env.DB.prepare(`SELECT u.*,k.name class_name FROM users u LEFT JOIN classes k ON k.id=u.class_id WHERE u.id=? AND u.role='student' AND ${visible(c)}`).bind(c.req.param('id')).first<User & { class_name: string }>()
  need(s, 'الطالب غير موجود.', 404)
  const back = Math.min(12, Math.max(0, Math.trunc(Number(c.req.query('back')) || 0))), start = weekStart(-back), end = plus(start, 6), id = s!.id
  const [cur, prev, all, tasks, rest] = await Promise.all([week(c, id, start), week(c, id, plus(start, -7)), metrics(c, id), dailyTasks(c, s!), c.env.DB.batch<any>([
    c.env.DB.prepare('SELECT e.*,t.name teacher FROM evaluations e LEFT JOIN users t ON t.id=e.teacher_id WHERE student_id=? ORDER BY e.id DESC LIMIT 5').bind(id),
    c.env.DB.prepare(`SELECT b.title,e.day FROM events e JOIN badges b ON b.id=CAST(e.ref AS INTEGER) WHERE e.user_id=? AND e.type='badge' AND e.day BETWEEN ? AND ?`).bind(id, start, end),
    c.env.DB.prepare(`SELECT title,starts_at FROM live WHERE status!='ended' AND (class_id IS NULL OR class_id=?) AND starts_at>? ORDER BY starts_at LIMIT 3`).bind(s!.class_id, new Date().toISOString()),
    c.env.DB.prepare(`SELECT ref FROM events WHERE user_id=? AND type='ayah' AND day BETWEEN ? AND ?`).bind(id, start, end)])])
  return c.json({ student: { id, name: s!.name, need: s!.need, grade: s!.grade, class_name: s!.class_name }, back, start, end, today: today(), cur, prev, metrics: all, tasks, evaluations: rest[0].results, badges: rest[1].results, live: rest[2].results, ayahs: rest[3].results.map(r => r.ref) })
})
family.post('/children/:id/cheers', async c => { need(await c.env.DB.prepare(`SELECT 1 FROM users u WHERE u.id=? AND u.role='student' AND ${visible(c)}`).bind(c.req.param('id')).first(), 'الطالب غير موجود.', 404); return sendCheer(c) })
family.delete('/children/:id', async c => { await c.env.DB.prepare('DELETE FROM guardians WHERE parent_id=? AND student_id=?').bind(c.get('user').id, c.req.param('id')).run(); return c.json({ ok: true }) })
