import { Hono } from 'hono'
import { EVENT_FEATURE, AYAHS, EVENTS, FEATURES, LETTERS, MODULES, contrastWithWhite, TOPICS } from '../shared/config'
import { type C, type Env, Fail, body, audit, email, hashPw, httpsUrl, int, need, forget, settings, str, isStaff, tempPassword, today, visible as scope } from './lib'
import { dropMedia, mediaRoutes, playable, sweep } from './media'
import { allows, badgeList, overview } from './progress'
import { sendCheer } from './family'

export const staff = new Hono<Env>()
staff.use(async (c, next) => { need(isStaff(c.get('user')), 'هذه الصفحة للإدارة والمعلمين.', 403); await next() })
const admin = (c: C) => need(c.get('user').role === 'admin', 'هذا الإجراء للمدير فقط.', 403)
const isAdmin = (c: C) => c.get('user').role === 'admin'

staff.route('/', mediaRoutes)

/* ——— إدارة موحّدة للجداول ——— */
type Row = Record<string, unknown>
const list = (v: unknown, allowed: string[]) => JSON.stringify(Array.isArray(v) ? [...new Set(v.filter(x => allowed.includes(x)))] : [])
const flag = (v: unknown) => v === true || v === 1 || v === '1' ? 1 : 0
const optId = (v: unknown) => v === null || v === undefined || v === '' ? null : int(v, 'الاختيار', 1, 1e12)
const needKeys = async (c: C) => (await c.env.DB.prepare('SELECT key FROM needs').all<{ key: string }>()).results.map(r => r.key)
const TABLES: Record<string, { label: string; order: string; teacher?: boolean; read: (b: Row, c: C) => Promise<Row> }> = {
  classes: { label: 'فصل', order: 'name', read: async (b, c) => {
    const teacher_id = optId(b.teacher_id)
    if (teacher_id) need(await c.env.DB.prepare(`SELECT 1 FROM users WHERE id=? AND role IN ('teacher','admin')`).bind(teacher_id).first(), 'اختر معلمًا.')
    return { name: str(b.name, 'اسم الفصل', 80), code: str(b.code, 'رمز الفصل', 20, false) || tempPassword().slice(0, 6), teacher_id } } },
  content: { label: 'محتوى', order: 'module,sort,id', teacher: true, read: async (b, c) => {
    const module = String(b.module); need(['sign', 'meaning', 'makhraj', 'noorani', 'enrich', 'phrase', 'dict', 'fact'].includes(module), 'اختر القسم.')
    const ref = str(b.ref, module === 'phrase' ? 'التصنيف' : 'المرجع', 40, ['meaning', 'makhraj', 'phrase'].includes(module))
    if (module === 'meaning' || (module === 'sign' && ref)) need(AYAHS[+ref], 'اختر السورة.')
    if (module === 'dict' && ref) need(TOPICS.includes(ref), 'اختر التصنيف.')
    if (module === 'makhraj') need(LETTERS.includes(ref), 'اختر الحرف.')
    return { module, ref, title: str(b.title, 'العنوان', 160), body: str(b.body, 'النص', 5000, module === 'meaning' || module === 'fact'), data: str(b.data, module === 'dict' ? 'الكلمة في المصحف' : 'بطاقات الدرس', 3000, module === 'noorani'),
      url: await playable(c, b.url, ['sign', 'makhraj', 'dict'].includes(module)), captions: await playable(c, b.captions, false, true), needs: list(b.needs, await needKeys(c)), sort: int(b.sort ?? 0, 'الترتيب', 0, 9999), published: flag(b.published) } } },
  live: { label: 'حلقة', order: 'starts_at DESC', teacher: true, read: async (b, c) => {
    const class_id = optId(b.class_id), t = Date.parse(String(b.starts_at)); need(t, 'حدّد موعد الحلقة.')
    if (!isAdmin(c)) need(class_id && await c.env.DB.prepare('SELECT 1 FROM classes WHERE id=? AND teacher_id=?').bind(class_id, c.get('user').id).first(), 'اختر أحد فصولك.')
    return { title: str(b.title, 'عنوان الحلقة', 120), description: str(b.description, 'الوصف', 600, false), class_id, starts_at: new Date(t).toISOString(), duration: int(b.duration, 'المدة', 5, 300), mode: b.mode === 'onsite' ? 'onsite' : 'remote', url: '' } } },
  tasks: { label: 'مهمة', order: 'sort,id', read: async (b, c) => { need(String(b.event_type) in EVENTS, 'اختر نوع المهمة.'); return { title: str(b.title, 'المهمة', 120), event_type: b.event_type, target: int(b.target, 'العدد المطلوب', 1, 100), points: int(b.points, 'النقاط', 0, 1000), needs: list(b.needs, await needKeys(c)), sort: int(b.sort ?? 0, 'الترتيب', 0, 9999), active: flag(b.active) } } },
  badges: { label: 'شارة', order: 'sort,id', read: async b => { const m = String(b.metric); need(m in EVENTS || ['points', 'streak'].includes(m) || (m.startsWith('surah:') && AYAHS[+m.slice(6)]), 'اختر المقياس.'); return { title: str(b.title, 'اسم الشارة', 80), description: str(b.description, 'الوصف', 200, false), metric: m, threshold: int(b.threshold, 'الحد المطلوب', 1, 100000), points: int(b.points, 'النقاط', 0, 5000), sort: int(b.sort ?? 0, 'الترتيب', 0, 9999), active: flag(b.active) } } },
  announcements: { label: 'إعلان', order: 'id DESC', read: async (b, c) => ({ title: str(b.title, 'العنوان', 120), body: str(b.body, 'النص', 1000, false), needs: list(b.needs, await needKeys(c)), active: flag(b.active) }) },
}
const table = (c: C) => { const k = c.req.param('t')!, t = Object.hasOwn(TABLES, k) ? TABLES[k] : null; if (!t) throw new Fail(404, 'غير موجود.'); if (!t.teacher) admin(c); return { k, t } }
const mine = (c: C) => isAdmin(c) ? '' : ` AND owner_id=${c.get('user').id}`

staff.get('/t/:t', async c => { const { k, t } = table(c); return c.json((await c.env.DB.prepare(`SELECT * FROM ${k} WHERE 1=1${mine(c)} ORDER BY ${t.order} LIMIT 1000`).all()).results) })
staff.post('/t/:t', async c => {
  const { k, t } = table(c), v = await t.read(await body(c), c); if (t.teacher) v.owner_id = c.get('user').id
  const cols = Object.keys(v)
  const r = await c.env.DB.prepare(`INSERT OR IGNORE INTO ${k} (${cols}) VALUES (${cols.map(() => '?')}) RETURNING id`).bind(...Object.values(v)).first()
  need(r, 'رمز الفصل مستخدم. اختر رمزًا آخر.', 409); await audit(c, `إضافة ${t.label}`, String(v.title ?? v.name)); return c.json(r)
})
staff.put('/t/:t/:id', async c => {
  const { k, t } = table(c), v = await t.read(await body(c), c)
  const r = await c.env.DB.prepare(`UPDATE OR IGNORE ${k} SET ${Object.keys(v).map(x => x + '=?')} WHERE id=?${mine(c)}`).bind(...Object.values(v), c.req.param('id')).run()
  need(r.meta.changes, 'لم يُحفظ التعديل: العنصر غير موجود أو الرمز مكرر.', 409); await audit(c, `تعديل ${t.label}`, String(v.title ?? v.name)); if (k === 'content') c.executionCtx.waitUntil(sweep(c.env)); return c.json({ ok: true })
})
staff.delete('/t/:t/:id', async c => {
  const { k, t } = table(c), r = await c.env.DB.prepare(`DELETE FROM ${k} WHERE id=?${mine(c)} RETURNING *`).bind(c.req.param('id')).first<Row>()
  need(r, 'العنصر غير موجود.', 404); await audit(c, `حذف ${t.label}`, String(r!.title ?? r!.name)); if (k === 'content') c.executionCtx.waitUntil(sweep(c.env)); return c.json({ ok: true })
})

/* ——— ملفات الاحتياج والإعدادات ——— */
staff.put('/needs/:key', async c => {
  admin(c); const b = await body(c), enabled = flag(b.enabled)
  const r = await c.env.DB.prepare('UPDATE needs SET label=?,description=?,modules=?,features=?,enabled=? WHERE key=?').bind(str(b.label, 'الاسم', 60), str(b.description, 'الوصف', 200, false), list(b.modules, Object.keys(MODULES)), list(b.features, Object.keys(FEATURES)), enabled, c.req.param('key')).run()
  forget(); need(r.meta.changes, 'غير موجود.', 404); await audit(c, 'تعديل واجهة احتياج', b.label); return c.json({ ok: true })
})
staff.get('/settings', async c => { admin(c); return c.json(await settings(c, true)) })
staff.put('/settings', async c => {
  admin(c); const b = await body(c), out: Record<string, string> = {}
  for (const k of ['name', 'slogan']) if (k in b) out[k] = str(b[k], k === 'name' ? 'اسم المنصة' : 'الشعار', 80, k === 'name')
  if ('color' in b) { need(/^#[0-9a-f]{6}$/i.test(b.color), 'اللون غير صالح.'); need(contrastWithWhite(b.color) >= 4.5, 'هذا اللون فاتح، ولن يُقرأ النص الأبيض فوقه. اختر لونًا أغمق.'); out.color = b.color }
  for (const k of ['registration_open', 'require_approval', 'teacher_signup']) if (k in b) out[k] = String(flag(b[k]))
  for (const k of ['reciter_teach', 'reciter_murattal']) if (k in b) out[k] = httpsUrl(b[k], true).replace(/\/*$/, '/')
  for (const k of Object.keys(EVENTS)) if ('pt_' + k in b) out['pt_' + k] = String(int(b['pt_' + k], 'النقاط', 0, 1000))
  if ('surahs' in b) out.surahs = JSON.stringify(Array.isArray(b.surahs) ? b.surahs.filter((x: number) => AYAHS[x]) : [])
  need(Object.keys(out).length, 'لا يوجد ما يُحفظ.')
  await c.env.DB.batch(Object.entries(out).map(([k, v]) => c.env.DB.prepare('INSERT INTO settings (key,value) VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2').bind(k, v)))
  forget(); await audit(c, 'تعديل الإعدادات', Object.keys(out).join('، ')); return c.json({ ok: true })
})

/* ——— المستخدمون ——— */
staff.get('/users', async c => {
  const role = isAdmin(c) ? '' : ` AND u.role='student'`
  return c.json((await c.env.DB.prepare(`SELECT u.id,u.name,u.email,u.role,u.status,u.need,u.grade,u.class_id,u.created_at,u.last_seen,k.name class_name,
    (SELECT COALESCE(SUM(points),0) FROM event_totals WHERE user_id=u.id) points,(SELECT json_group_array(student_id) FROM guardians WHERE parent_id=u.id) children, r.id IS NOT NULL reset FROM users u LEFT JOIN classes k ON k.id=u.class_id LEFT JOIN reset_requests r ON r.user_id=u.id
    WHERE ${scope(c)}${role} ORDER BY u.status='pending' DESC, reset DESC, u.id DESC LIMIT 2000`).all()).results)
})
const userFields = async (c: C, b: Row) => {
  need(['student', 'teacher', 'admin', 'parent'].includes(String(b.role)) && ['active', 'pending', 'disabled'].includes(String(b.status)), 'الدور أو الحالة غير صحيحة.')
  need(b.role !== 'student' || (await needKeys(c)).includes(String(b.need)), 'اختر نوع الطالب.')
  return [str(b.name, 'الاسم', 80), email(b.email), b.role, b.status, b.role === 'student' ? b.need : 'none', str(b.grade, 'الصف', 60, false), optId(b.class_id)]
}
/** أبناء ولي الأمر كما اختارهم المدير */
async function setChildren(c: C, id: number, b: Row) {
  const ids = b.role === 'parent' && Array.isArray(b.children) ? [...new Set(b.children.map(x => int(x, 'الطالب', 1, 1e12)))].slice(0, 30) : []
  if (b.role === 'parent' && !Array.isArray(b.children)) return
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM guardians WHERE parent_id=?').bind(id), ...ids.map(s => c.env.DB.prepare(`INSERT INTO guardians (parent_id,student_id) SELECT ?,id FROM users WHERE id=? AND role='student'`).bind(id, s))])
}
staff.post('/users', async c => {
  admin(c); const b = await body(c), pw = tempPassword()
  const r = await c.env.DB.prepare('INSERT OR IGNORE INTO users (name,email,role,status,need,grade,class_id,pass,must_change) VALUES (?,?,?,?,?,?,?,?,1) RETURNING id').bind(...await userFields(c, { status: 'active', ...b }), await hashPw(pw)).first<{ id: number }>()
  need(r, 'هذا البريد مسجّل من قبل.', 409); await setChildren(c, r!.id, b); await audit(c, 'إضافة مستخدم', String(b.name)); return c.json({ password: pw })
})
staff.put('/users/:id', async c => {
  admin(c); const b = await body(c), id = +c.req.param('id'), me = c.get('user')
  if (id === me.id) need(b.role === 'admin' && b.status === 'active', 'لا يمكنك تغيير دورك أو إيقاف حسابك.')
  const r = await c.env.DB.prepare('UPDATE OR IGNORE users SET name=?,email=?,role=?,status=?,need=?,grade=?,class_id=? WHERE id=?').bind(...await userFields(c, b), id).run()
  need(r.meta.changes, 'لم يُحفظ: الحساب غير موجود أو البريد مستخدم.', 409)
  await setChildren(c, id, b); if (b.role !== 'student') await c.env.DB.prepare('DELETE FROM guardians WHERE student_id=?').bind(id).run()
  if (b.status !== 'active') await c.env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run()
  await audit(c, 'تعديل مستخدم', String(b.name)); return c.json({ ok: true })
})
staff.post('/users/:id/reset', async c => {
  admin(c); const id = +c.req.param('id'), pw = tempPassword()
  need(id !== c.get('user').id, 'غيّر كلمة مرورك من صفحة حسابي.')
  const r = await c.env.DB.prepare('UPDATE users SET pass=?,must_change=1 WHERE id=? RETURNING name').bind(await hashPw(pw), id).first<{ name: string }>(); need(r, 'غير موجود.', 404)
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id), c.env.DB.prepare('DELETE FROM reset_requests WHERE user_id=?').bind(id)])
  await audit(c, 'كلمة مرور مؤقتة', r!.name); return c.json({ password: pw })
})
staff.delete('/users/:id', async c => {
  admin(c); const id = +c.req.param('id'); need(id !== c.get('user').id, 'لا يمكنك حذف حسابك.')
  const clips = (await c.env.DB.prepare(`SELECT url FROM recitations WHERE student_id=?1 UNION SELECT reply_url FROM recitations WHERE student_id=?1 UNION SELECT '/api/media/'||m.id||'.'||m.ext FROM media m JOIN users u ON u.id=m.owner_id WHERE u.id=?1 AND u.role='student' AND m.private=1`).bind(id).all<{ url: string }>()).results
  const r = await c.env.DB.prepare('DELETE FROM users WHERE id=? RETURNING name').bind(id).first<{ name: string }>(); need(r, 'غير موجود.', 404)
  await dropMedia(c, clips.map(x => x.url)); await audit(c, 'حذف مستخدم', r!.name); return c.json({ ok: true })
})
async function student(c: C) {
  const s = await c.env.DB.prepare(`SELECT u.id,u.name,u.email,u.need,u.grade,u.last_seen,k.name class_name FROM users u LEFT JOIN classes k ON k.id=u.class_id WHERE u.id=? AND u.role='student' AND ${scope(c)}`).bind(c.req.param('id')).first<any>()
  need(s, 'الطالب غير موجود.', 404); return s
}
staff.get('/students/:id', async c => {
  const s = await student(c)
  const [done, evs, days, voice] = await c.env.DB.batch<any>([
    c.env.DB.prepare(`SELECT type,ref FROM events WHERE user_id=? AND type IN ('ayah','letter','lesson')`).bind(s.id),
    c.env.DB.prepare('SELECT e.*,t.name teacher FROM evaluations e LEFT JOIN users t ON t.id=e.teacher_id WHERE student_id=? ORDER BY e.id DESC LIMIT 30').bind(s.id),
    c.env.DB.prepare('SELECT day,COUNT(*) n FROM events WHERE user_id=? AND day>=? GROUP BY day').bind(s.id, today(-29)),
    c.env.DB.prepare('SELECT letter,level FROM voice_letters WHERE user_id=? AND level>1 ORDER BY level DESC,letter').bind(s.id)])
  const g = await c.env.DB.prepare('SELECT u.name FROM guardians g JOIN users u ON u.id=g.parent_id WHERE g.student_id=?').bind(s.id).all<{ name: string }>()
  return c.json({ student: s, guardians: g.results.map(x => x.name), ...(await badgeList(c, s.id)).list, done: done.results, evaluations: evs.results, days: days.results, voice: voice.results, assigned: (await overview(c, s)).assigned, today: today() })
})
staff.post('/students/:id/cheers', async c => { await student(c); return sendCheer(c) })
staff.post('/students/:id/tasks', async c => {
  const s = await student(c), b = await body(c); need(String(b.event_type) in EVENTS, 'اختر نوع المهمة.'); need(await allows(c, s, EVENT_FEATURE[b.event_type]), 'هذه المهمة ليست ضمن واجهة هذا الطالب.')
  need((await c.env.DB.prepare('SELECT COUNT(*) n FROM assigned WHERE student_id=? AND done_day IS NULL').bind(s.id).first<{ n: number }>())!.n < 5, 'لديه 5 مهام خاصة لم تُنجز. احذف واحدة أولًا حتى لا تتراكم عليه.')
  await c.env.DB.prepare('INSERT INTO assigned (student_id,teacher_id,title,event_type,target,points) VALUES (?,?,?,?,?,?)').bind(s.id, c.get('user').id, str(b.title, 'المهمة', 120), b.event_type, int(b.target, 'العدد', 1, 50), int(b.points, 'النقاط', 0, 100)).run()
  await audit(c, 'مهمة خاصة', s.name); return c.json({ ok: true })
})
staff.delete('/students/:id/tasks/:task', async c => { const s = await student(c); await c.env.DB.prepare('DELETE FROM assigned WHERE id=? AND student_id=?').bind(c.req.param('task'), s.id).run(); return c.json({ ok: true }) })
staff.post('/students/:id/evaluations', async c => {
  const s = await student(c), b = await body(c), g = (k: string, l: string) => b[k] === '' || b[k] == null ? null : int(b[k], l, 1, 5)
  const v = [g('tilawah', 'التلاوة'), g('hifz', 'الحفظ'), g('makhraj', 'المخارج'), g('noorani', 'النورانية')], note = str(b.note, 'الملاحظة', 1000, false)
  need(v.some(x => x) || note, 'أضف درجة واحدة على الأقل أو ملاحظة.')
  await c.env.DB.prepare('INSERT INTO evaluations (student_id,teacher_id,tilawah,hifz,makhraj,noorani,note) VALUES (?,?,?,?,?,?,?)').bind(s.id, c.get('user').id, ...v, note).run()
  await audit(c, 'تقييم طالب', s.name); return c.json({ ok: true })
})
staff.get('/myclasses', async c => c.json((await c.env.DB.prepare(`SELECT id,name,code FROM classes u WHERE ${isAdmin(c) ? '1=1' : 'teacher_id=' + c.get('user').id} ORDER BY name`).all()).results))

/* ——— الاقتراحات والسجل ——— */
staff.get('/suggestions', async c => { admin(c); return c.json((await c.env.DB.prepare('SELECT s.*,u.name,u.need FROM suggestions s LEFT JOIN users u ON u.id=s.user_id ORDER BY s.status=\'new\' DESC,s.id DESC LIMIT 500').all()).results) })
staff.put('/suggestions/:id', async c => {
  admin(c); const b = await body(c); need(['new', 'review', 'done'].includes(b.status), 'الحالة غير صحيحة.')
  await c.env.DB.prepare('UPDATE suggestions SET status=?,reply=? WHERE id=?').bind(b.status, str(b.reply, 'الرد', 1000, false), c.req.param('id')).run(); return c.json({ ok: true })
})
staff.get('/audit', async c => { admin(c); return c.json((await c.env.DB.prepare('SELECT a.id,a.action,a.target,a.created_at,u.name FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300').all()).results) })

/* ——— التقارير ——— */
staff.get('/reports', async c => {
  const q = c.req.query(), date = (v: string | undefined, d: string) => /^\d{4}-\d\d-\d\d$/.test(v ?? '') ? v! : d
  const from = date(q.from, today(-29)), to = date(q.to, today())
  need(from <= to && (Date.parse(to) - Date.parse(from)) / 86400_000 <= 366, 'اختر فترة صحيحة لا تتجاوز سنة.')
  const w = [scope(c), `u.role='student'`], a: unknown[] = []
  if (q.class) { w.push('u.class_id=?'); a.push(q.class) }
  if (q.need) { w.push('u.need=?'); a.push(q.need) }
  const W = w.join(' AND '), db = c.env.DB
  const [days, types, needs, rows] = await db.batch<any>([
    db.prepare(`SELECT e.day,COUNT(DISTINCT e.user_id) students,COUNT(*) n FROM events e JOIN users u ON u.id=e.user_id WHERE ${W} AND e.type NOT IN ('task','badge','gift','week','chest') AND e.day BETWEEN ? AND ? GROUP BY e.day`).bind(...a, from, to),
    db.prepare(`SELECT e.type,COUNT(*) n FROM events e JOIN users u ON u.id=e.user_id WHERE ${W} AND e.day BETWEEN ? AND ? GROUP BY e.type`).bind(...a, from, to),
    db.prepare(`SELECT u.need,COUNT(DISTINCT u.id) students,COUNT(DISTINCT e.user_id) active FROM users u LEFT JOIN events e ON e.user_id=u.id AND e.day BETWEEN ? AND ? WHERE ${W} GROUP BY u.need`).bind(from, to, ...a),
    db.prepare(`SELECT u.id,u.name,u.need,k.name class_name,COALESCE(SUM(e.points),0) points,COUNT(DISTINCT e.day) days,
      COUNT(CASE WHEN e.type='ayah' THEN 1 END) ayah,COUNT(CASE WHEN e.type='review' THEN 1 END) review,COUNT(CASE WHEN e.type='letter' THEN 1 END) letter,COUNT(CASE WHEN e.type='lesson' THEN 1 END) lesson,COUNT(CASE WHEN e.type='recite' THEN 1 END) recite,COUNT(CASE WHEN e.type='attend' THEN 1 END) attend
      FROM users u LEFT JOIN classes k ON k.id=u.class_id LEFT JOIN events e ON e.user_id=u.id AND e.day BETWEEN ? AND ? WHERE ${W} GROUP BY u.id ORDER BY points DESC,u.name LIMIT 2000`).bind(from, to, ...a)])
  return c.json({ from, to, days: days.results, types: Object.fromEntries(types.results.map(r => [r.type, r.n])), needs: needs.results, rows: rows.results })
})
staff.get('/overview', async c => {
  const db = c.env.DB, S = scope(c), n = async (sql: string) => (await db.prepare(sql).first<{ n: number }>())!.n
  const [students, activeToday, pending, resets, suggestions, recitations, live] = await Promise.all([
    n(`SELECT COUNT(*) n FROM users u WHERE u.role='student' AND ${S}`),
    n(`SELECT COUNT(DISTINCT e.user_id) n FROM events e JOIN users u ON u.id=e.user_id WHERE e.day='${today()}' AND u.role='student' AND ${S}`),
    isAdmin(c) ? n(`SELECT COUNT(*) n FROM users WHERE status='pending'`) : 0, isAdmin(c) ? n('SELECT COUNT(*) n FROM reset_requests') : 0,
    isAdmin(c) ? n(`SELECT COUNT(*) n FROM suggestions WHERE status='new'`) : 0,
    n(`SELECT COUNT(*) n FROM recitations r JOIN users u ON u.id=r.student_id WHERE r.status='new' AND ${S}`),
    n(`SELECT COUNT(*) n FROM live u WHERE status!='ended' AND substr(starts_at,1,10)>='${today(-1)}' AND ${isAdmin(c) ? '1=1' : `(owner_id=${c.get('user').id} OR ${S})`}`)])
  const quiet = (await db.prepare(`SELECT u.id,u.name,u.need,MAX(e.day) last FROM users u LEFT JOIN events e ON e.user_id=u.id WHERE u.role='student' AND u.status='active' AND ${S} GROUP BY u.id HAVING last IS NULL OR last<? ORDER BY last LIMIT 8`).bind(today(-6)).all()).results
  return c.json({ students, activeToday, pending, resets, suggestions, recitations, live, quiet, today: today() })
})
