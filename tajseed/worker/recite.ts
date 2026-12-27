import { Hono } from 'hono'
import { AYAHS } from '../shared/config'
import { localMedia, resolveMedia } from '../shared/embed'
import { type C, type Env, type User, audit, body, int, isStaff, need, str, throttle, today, visible } from './lib'
import { dropMedia } from './media'
import { record } from './progress'

const COLS = `r.id,r.student_id,r.surah,r.from_ayah,r.to_ayah,r.url,r.touch,r.note,r.status,r.reply,r.reply_url,r.marks,r.reviewed_at,r.seen,r.created_at,u.name student,u.need,t.name teacher`
const FROM = 'FROM recitations r JOIN users u ON u.id=r.student_id LEFT JOIN users t ON t.id=r.reviewer_id'
export const recite = new Hono<Env>()

/** المقطع مرفوع من صاحب الطلب نفسه، وخاص، وصوت أو فيديو */
async function ownClip(c: C, v: unknown) {
  const s = String(v ?? ''), l = localMedia(s)
  need(l && ['video', 'audio'].includes(resolveMedia(s)?.kind ?? '') && await c.env.DB.prepare('SELECT 1 FROM media WHERE id=? AND ext=? AND owner_id=? AND ready=1 AND private=1').bind(l[1], l[2], c.get('user').id).first(), 'المقطع غير موجود. سجّله مرة أخرى.')
  return s
}
const one = async (c: C) => {
  const r = await c.env.DB.prepare(`SELECT ${COLS} ${FROM} WHERE r.id=? AND ${visible(c)}`).bind(c.req.param('id')).first<any>()
  need(r, 'التسميع غير موجود.', 404); return r
}
recite.get('/', async c => {
  const u = c.get('user'), w = [visible(c)]
  if (c.req.query('new')) w.push(`r.status='new'`)
  const student = Number(c.req.query('student')); if (student) w.push(`r.student_id=${Math.trunc(student)}`)
  const { results } = await c.env.DB.prepare(`SELECT ${COLS} ${FROM} WHERE ${w.join(' AND ')} ORDER BY ${isStaff(u) ? `r.status='new' DESC,CASE WHEN r.status='new' THEN r.id ELSE -r.id END` : 'r.id DESC'} LIMIT 100`).all()
  if (u.role === 'student') await c.env.DB.prepare('UPDATE recitations SET seen=1 WHERE student_id=? AND seen=0').bind(u.id).run()
  return c.json(results)
})
recite.post('/', async c => {
  const u = c.get('user'), b = await body(c); need(u.role === 'student', 'التسميع لحسابات الطلاب.', 403)
  const n = AYAHS[+b.surah]; need(n, 'اختر السورة.')
  const from = int(b.from, 'من آية', 1, n), to = int(b.to, 'إلى آية', from, n), note = str(b.note, 'رسالتك للمعلم', 300, false)
  // تسميع باللمس: رتّب الطالب الكلمات من ذاكرته، بلا صوت ولا كاميرا
  const touch = b.touch ? JSON.stringify({ wrong: int(b.touch.wrong, 'المحاولات', 0, 9999), words: int(b.touch.words, 'الكلمات', 1, 9999), hard: Array.isArray(b.touch.hard) ? b.touch.hard.slice(0, 40).map((x: unknown) => int(x, 'الآية', from, to)) : [] }) : ''
  const url = touch ? '' : await ownClip(c, b.url)
  await throttle(c, 'recite:' + u.id, 20, 86400)
  return c.json(await c.env.DB.prepare('INSERT INTO recitations (student_id,surah,from_ayah,to_ayah,url,touch,note) VALUES (?,?,?,?,?,?,?) RETURNING id').bind(u.id, +b.surah, from, to, url, touch, note).first())
})
recite.post('/:id/review', async c => {
  const u = c.get('user'); need(isStaff(u), 'هذا الإجراء للمعلم.', 403)
  const r = await one(c), b = await body(c); need(b.status === 'ok' || b.status === 'again', 'اختر النتيجة.')
  const reply = str(b.reply, 'التعليق', 1000, false), reply_url = !b.reply_url ? '' : b.reply_url === r.reply_url ? r.reply_url : await ownClip(c, b.reply_url)
  need(b.marks === undefined || (Array.isArray(b.marks) && b.marks.length <= 30), 'الملاحظات كثيرة.')
  const marks = (b.marks ?? []).map((m: any) => ({ t: int(Math.floor(Number(m?.t)), 'وقت الملاحظة', 0, 3600), text: str(m?.text, 'الملاحظة', 200) })).sort((x: any, y: any) => x.t - y.t)
  need(b.status === 'ok' || reply || reply_url || marks.length, 'اكتب للطالب ما الذي يعيده، أو صوّر له الرد.')
  await c.env.DB.prepare(`UPDATE recitations SET status=?,reply=?,reply_url=?,marks=?,reviewer_id=?,reviewed_at=datetime('now'),seen=0 WHERE id=?`).bind(b.status, reply, reply_url, JSON.stringify(marks), u.id, r.id).run()
  if (r.reply_url && r.reply_url !== reply_url) await dropMedia(c, [r.reply_url])
  if (b.status === 'ok') {
    const s = await c.env.DB.prepare('SELECT * FROM users WHERE id=?').bind(r.student_id).first<User>()
    await record(c, s!, 'recite', `${r.surah}:${r.from_ayah}-${r.to_ayah}`) // المقطع نفسه لا يُحتسب مرتين
  }
  await audit(c, 'مراجعة تسميع', r.student); return c.json({ ok: true })
})
recite.delete('/:id', async c => {
  const u = c.get('user'); need(u.role === 'student' || u.role === 'admin', 'يحذفه صاحبه أو المدير.', 403)
  const r = await one(c); await c.env.DB.prepare('DELETE FROM recitations WHERE id=?').bind(r.id).run()
  await dropMedia(c, [r.url, r.reply_url].filter(Boolean)); if (u.role === 'admin') await audit(c, 'حذف تسميع', r.student)
  return c.json({ ok: true })
})

/** بداية الأسبوع: الأحد */
export const weekStart = (o = 0) => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - d.getUTCDay() + o * 7); return d.toISOString().slice(0, 10) }
export const plus = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)
