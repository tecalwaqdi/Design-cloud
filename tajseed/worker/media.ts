import { Hono } from 'hono'
import { MAX_UPLOAD, PART, STUDENT_UPLOAD, UPLOAD_TYPES, localMedia, resolveMedia } from '../shared/embed'
import { type C, type Env, Fail, body, int, isStaff, need, str, throttle, visible } from './lib'

type M = { id: number; key: string; type: string; ext: string; size: number; upload_id: string; ready: number; owner_id: number; private: number }

/** يقبل رابطًا يعمل داخل المنصة، أو ملفًا مرفوعًا مكتملًا */
export async function playable(c: C, v: unknown, required: boolean, captions = false) {
  const s = str(v, captions ? 'ملف الترجمة' : 'المقطع: ارفع ملفًا أو ضع رابطًا', 700, required); if (!s) return ''
  const l = localMedia(s)
  if (l) { const m = await c.env.DB.prepare('SELECT ext FROM media WHERE id=? AND ready=1 AND private=0').bind(l[1]).first<{ ext: string }>(); need(m?.ext === l[2] && (l[2] === 'vtt') === captions, 'الملف المرفوع غير موجود. ارفعه مرة أخرى.'); return s }
  need(!captions, 'ارفع ملف الترجمة بصيغة VTT.')
  need(resolveMedia(s), 'لا يمكن عرض هذا الرابط داخل المنصة. تأكد أنه رابط المقطع نفسه، أو نزّل المقطع وارفعه ملفًا.')
  return s
}
/** تعمل المنصة قبل تفعيل مساحة الملفات، ويتوقف الرفع وحده */
const bucket = (c: C) => { if (!c.env.MEDIA) throw new Fail(409, 'رفع الملفات غير مفعّل بعد. أخبر إدارة المنصة.'); return c.env.MEDIA }
const REF = `(SELECT url FROM content UNION SELECT captions FROM content UNION SELECT url FROM cell_media UNION SELECT url FROM recitations UNION SELECT reply_url FROM recitations)`
/** يحذف ما لم يعد مستخدمًا. مهلة يوم تحمي ما رُفع ولم يُحفظ بعد */
export async function sweep(env: Env['Bindings']) {
  if (!env.MEDIA) return
  const { results } = await env.DB.prepare(`SELECT id,key FROM media WHERE created_at<datetime('now','-1 day') AND '/api/media/'||id||'.'||ext NOT IN ${REF} LIMIT 50`).all<M>()
  if (!results.length) return
  await env.MEDIA.delete(results.map(r => r.key))
  await env.DB.batch(results.map(r => env.DB.prepare('DELETE FROM media WHERE id=?').bind(r.id)))
}
/** حذف فوري لمقاطع التسميع الخاصة */
export async function dropMedia(c: C, urls: string[]) {
  for (const u of urls) { const m = localMedia(u) && await c.env.DB.prepare('DELETE FROM media WHERE id=? AND private=1 RETURNING key').bind(localMedia(u)![1]).first<{ key: string }>(); if (m) await c.env.MEDIA?.delete(m.key) }
}

export async function serveMedia(c: C) {
  const f = /^(\d+)\.(\w+)$/.exec(c.req.param('file') ?? '')
  const m = f && await c.env.DB.prepare('SELECT * FROM media WHERE id=? AND ext=? AND ready=1').bind(f[1], f[2]).first<M>()
  need(m, 'الملف غير موجود.', 404)
  if (m!.private && m!.owner_id !== c.get('user').id) need(await c.env.DB.prepare(`SELECT 1 FROM recitations r JOIN users u ON u.id=r.student_id WHERE (r.url=?1 OR r.reply_url=?1) AND ${visible(c)}`).bind('/api/media/' + f![0]).first(), 'الملف غير موجود.', 404)
  const h: Record<string, string> = { 'Content-Type': m!.type + (m!.ext === 'vtt' ? '; charset=utf-8' : ''), 'Accept-Ranges': 'bytes', 'Cache-Control': `private, max-age=${m!.private ? 600 : 86400}`, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': 'inline' }
  const r = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? '')
  let range: { offset: number; length: number } | undefined
  if (r && (r[1] || r[2])) {
    const start = r[1] ? +r[1] : Math.max(0, m!.size - +r[2]), end = r[1] && r[2] ? Math.min(+r[2], m!.size - 1) : m!.size - 1
    if (start >= m!.size || start > end) return c.body(null, 416, { ...h, 'Content-Range': `bytes */${m!.size}` })
    range = { offset: start, length: end - start + 1 }; h['Content-Range'] = `bytes ${start}-${end}/${m!.size}`
  }
  const o = await bucket(c).get(m!.key, range && { range }); need(o, 'الملف غير موجود.', 404)
  h['Content-Length'] = String(range?.length ?? m!.size)
  return c.body(o!.body as ReadableStream, range ? 206 : 200, h)
}

/** الرفع: للإدارة والمعلمين، وللطالب في التسميع فقط */
export const uploads = new Hono<Env>()
export const mediaRoutes = new Hono<Env>()
const own = async (c: C) => { const m = await c.env.DB.prepare('SELECT * FROM media WHERE id=? AND owner_id=? AND ready=0').bind(c.req.param('id'), c.get('user').id).first<M>(); need(m, 'عملية الرفع غير موجودة.', 404); return m! }
uploads.post('/', async c => {
  const u = c.get('user'), staff = isStaff(u); need(staff || u.role === 'student', 'الرفع غير متاح لحسابك.', 403)
  const b = await body(c), type = String(b.type), ext = Object.hasOwn(UPLOAD_TYPES, type) ? UPLOAD_TYPES[type] : ''
  need(ext && (staff || /^(video|audio)\//.test(type)), 'نوع الملف غير مدعوم.'); need(staff || Number(b.size) <= STUDENT_UPLOAD, 'المقطع أكبر من 100 ميجابايت. صوّر مقطعًا أقصر.')
  if (!staff) await throttle(c, 'up:' + u.id, 40, 86400)
  const size = int(b.size, 'حجم الملف', 1, MAX_UPLOAD), key = `${crypto.randomUUID()}.${ext}`
  const up = await bucket(c).createMultipartUpload(key, { httpMetadata: { contentType: type } })
  const r = await c.env.DB.prepare('INSERT INTO media (key,name,type,ext,size,upload_id,owner_id,private) VALUES (?,?,?,?,?,?,?,?) RETURNING id').bind(key, str(b.name, 'اسم الملف', 1000).slice(-150), type, ext, size, up.uploadId, u.id, staff && !b.private ? 0 : 1).first<{ id: number }>()
  return c.json(r)
})
uploads.put('/:id/:part', async c => {
  const m = await own(c), n = int(c.req.param('part'), 'رقم الجزء', 1, Math.ceil(m.size / PART)), len = Number(c.req.header('content-length'))
  need(len === Math.min(PART, m.size - (n - 1) * PART) && c.req.raw.body, 'حجم الجزء غير صحيح.')
  return c.json(await bucket(c).resumeMultipartUpload(m.key, m.upload_id).uploadPart(n, c.req.raw.body!))
})
uploads.post('/:id/done', async c => {
  const m = await own(c), b = await body(c)
  need(Array.isArray(b.parts) && b.parts.length === Math.ceil(m.size / PART), 'لم يكتمل الرفع.')
  const o = await bucket(c).resumeMultipartUpload(m.key, m.upload_id).complete(b.parts.map((p: any) => ({ partNumber: Number(p?.partNumber), etag: String(p?.etag) }))).catch(() => null)
  need(o && o.size === m.size, 'لم يكتمل الرفع. حاول مرة أخرى.')
  await c.env.DB.prepare('UPDATE media SET ready=1,upload_id=NULL WHERE id=?').bind(m.id).run()
  return c.json({ url: `/api/media/${m.id}.${m.ext}` })
})
uploads.delete('/:id', async c => {
  const m = await own(c); await bucket(c).resumeMultipartUpload(m.key, m.upload_id).abort().catch(() => {}); await bucket(c).delete(m.key)
  await c.env.DB.prepare('DELETE FROM media WHERE id=?').bind(m.id).run(); return c.json({ ok: true })
})

/* ——— أصوات بطاقات النورانية ——— */
const lesson = async (c: C) => {
  const u = c.get('user'), l = await c.env.DB.prepare(`SELECT id,title,data FROM content WHERE id=? AND module='noorani' ${u.role === 'admin' ? '' : 'AND owner_id=' + u.id}`).bind(c.req.param('id')).first<{ id: number; title: string; data: string }>()
  need(l, 'الدرس غير موجود.', 404); return l!
}
mediaRoutes.get('/cells/:id', async c => { const l = await lesson(c); return c.json({ ...l, clips: Object.fromEntries((await c.env.DB.prepare('SELECT cell,url FROM cell_media WHERE content_id=?').bind(l.id).all<{ cell: string; url: string }>()).results.map(r => [r.cell, r.url])) }) })
mediaRoutes.put('/cells/:id', async c => {
  const l = await lesson(c), b = await body(c), cell = String(b.cell); need(l.data.split(/\s+/).includes(cell), 'البطاقة ليست في هذا الدرس.')
  const url = await playable(c, b.url, false)
  if (url) { need(['audio', 'video'].includes(resolveMedia(url)!.kind) && localMedia(url), 'ارفع ملف صوت أو فيديو.'); await c.env.DB.prepare('INSERT INTO cell_media (content_id,cell,url) VALUES (?1,?2,?3) ON CONFLICT DO UPDATE SET url=?3').bind(l.id, cell, url).run() }
  else await c.env.DB.prepare('DELETE FROM cell_media WHERE content_id=? AND cell=?').bind(l.id, cell).run()
  return c.json({ ok: true })
})
