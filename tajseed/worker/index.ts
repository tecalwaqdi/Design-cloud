import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { CONTENT_FEATURE, GAME_FEATURE, FEATURES, LETTERS, goalOf, GAMES, GAME_MIN } from '../shared/config'
import { type C, type Env, type User, body, conf, DUMMY, Fail, checkPw, email, hashPw, int, need, password, randomToken, settings, isStaff, sha, str, throttle, today, weekStart } from './lib'
import { allows, typeFeatures, badgeList, forNeed, overview, record, openChest } from './progress'
import { serveMedia, sweep, uploads } from './media'
import { family, guardians } from './family'
import { recite } from './recite'
import { staff } from './staff'

const app = new Hono<Env>().basePath('/api')
const DAYS = 30

app.onError((e, c) => {
  if (e instanceof Fail) return c.json({ error: e.message }, e.status)
  if (e instanceof SyntaxError) return c.json({ error: 'الطلب غير صالح.' }, 400)
  console.error(e); return c.json({ error: 'حدث خطأ في الخادم. حاول مرة أخرى.' }, 500)
})
app.notFound(c => c.json({ error: 'غير موجود.' }, 404))

app.use(async (c, next) => {
  c.header('Cache-Control', 'no-store')
  if (c.req.method !== 'GET') need(c.req.header('origin') === new URL(c.req.url).origin, 'الطلب مرفوض.', 403) // حماية CSRF
  const t = getCookie(c, 'tj')
  if (t) {
    const u = await c.env.DB.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at>? AND u.status='active'`).bind(await sha(t), Math.floor(Date.now() / 1000)).first<User & { last_seen: string }>()
    if (u) {
      c.set('user', u)
      if (!u.last_seen || Date.now() - Date.parse(u.last_seen) > 300_000) c.executionCtx.waitUntil(c.env.DB.prepare('UPDATE users SET last_seen=? WHERE id=?').bind(new Date().toISOString(), u.id).run())
    }
  }
  await next()
})

const pub = (u?: User) => u ? { id: u.id, name: u.name, email: u.email, role: u.role, need: u.need, prefs: JSON.parse(u.prefs), grade: u.grade, class_id: u.class_id, must_change: !!u.must_change } : null
async function signIn(c: C, id: number) {
  const t = randomToken(), exp = Math.floor(Date.now() / 1000) + DAYS * 86400
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(Math.floor(Date.now() / 1000)),
    c.env.DB.prepare('INSERT INTO sessions (token,user_id,expires_at) VALUES (?,?,?)').bind(await sha(t), id, exp)])
  setCookie(c, 'tj', t, { httpOnly: true, sameSite: 'Lax', secure: new URL(c.req.url).protocol === 'https:', path: '/', maxAge: DAYS * 86400 })
}
const ip = (c: C) => c.req.header('cf-connecting-ip') ?? 'local'
const PUBLIC = ['name', 'slogan', 'color', 'registration_open', 'teacher_signup', 'surahs', 'reciter_teach', 'reciter_murattal']

app.get('/boot', async c => {
  const u = c.get('user'), { settings: s, needs: n } = await conf(c, !!u && isStaff(u)), db = c.env.DB, own = u?.role === 'student' ? await typeFeatures(c, u) : null
  const [a, w, f] = await db.batch<any>([db.prepare(`SELECT id FROM users WHERE role='admin' LIMIT 1`), ...(u ? [db.prepare(`SELECT id,title,body FROM announcements WHERE active=1 AND ${forNeed('needs')} ORDER BY id DESC LIMIT 3`).bind(u.need), db.prepare(`SELECT DISTINCT module m FROM content WHERE published=1 ${isStaff(u) ? '' : 'AND ' + forNeed('needs')}`).bind(...(isStaff(u) ? [] : [u.need]))] : [])])
  const news = w?.results ?? [], filled = (f?.results ?? []).map(x => x.m as string).filter(m => !own || !CONTENT_FEATURE[m] || own.includes(CONTENT_FEATURE[m]))
  return c.json({
    filled, settings: Object.fromEntries(PUBLIC.map(k => [k, s[k]])), user: pub(u), news, needsSetup: !a.results.length,
    needs: n.map(x => ({ ...x, modules: JSON.parse(x.modules), features: JSON.parse(x.features) })),
  })
})

/* ——— الدخول ——— */
app.post('/auth/setup', async c => {
  await throttle(c, 'setup:' + ip(c), 10, 900)
  const b = await body(c)
  need(c.env.SETUP_KEY && await sha(String(b.key ?? '')) === await sha(c.env.SETUP_KEY), 'مفتاح الإعداد غير صحيح.', 403)
  // شرط داخل الإدراج نفسه: لا يُنشأ إلا أول مدير
  const r = await c.env.DB.prepare(`INSERT INTO users (email,name,pass,role) SELECT ?,?,?,'admin' WHERE NOT EXISTS (SELECT 1 FROM users WHERE role='admin') RETURNING id`)
    .bind(email(b.email), str(b.name, 'الاسم', 80), await hashPw(password(b.password))).first<{ id: number }>()
  need(r, 'سبق إعداد المنصة.', 409); await signIn(c, r!.id)
  return c.json({ ok: true })
})
async function readPrefs(v: any, old = '{}') {
  const f: Record<string, boolean> = {}, goal = goalOf('goal' in (v ?? {}) ? v : JSON.parse(old))
  if (v && !('features' in v)) return JSON.stringify({ ...JSON.parse(old), goal })
  for (const k of Object.keys(FEATURES)) if (typeof v?.features?.[k] === 'boolean') f[k] = v.features[k]
  return JSON.stringify({ features: f, goal })
}
async function validNeed(c: C, v: unknown) {
  const r = await c.env.DB.prepare('SELECT key FROM needs WHERE key=? AND enabled=1').bind(String(v ?? '')).first<{ key: string }>()
  need(r, 'اختر نوع الطالب أولًا.'); return r!.key
}
async function classByCode(c: C, code: unknown) {
  const s = str(code, 'رمز الفصل', 20, false); if (!s) return null
  const r = await c.env.DB.prepare('SELECT id FROM classes WHERE code=? COLLATE NOCASE').bind(s).first<{ id: number }>()
  need(r, 'رمز الفصل غير صحيح. اتركه فارغًا إن لم يكن معك.'); return r!.id
}
app.post('/auth/register', async c => {
  await throttle(c, 'reg:' + ip(c), 100, 3600)
  const b = await body(c), s = await settings(c), role = b.role === 'teacher' ? 'teacher' : b.role === 'parent' ? 'parent' : 'student'
  need(s.registration_open === '1' && (role !== 'teacher' || s.teacher_signup === '1'), 'التسجيل مغلق حاليًا.', 403)
  need(b.consent === true, 'وافق على حفظ بيانات الاحتياج للمتابعة.')
  const status = role === 'teacher' || s.require_approval === '1' ? 'pending' : 'active'
  const need_ = role === 'student' ? await validNeed(c, b.need) : 'none'
  const mail = email(b.email)
  const r = await c.env.DB.prepare('INSERT OR IGNORE INTO users (email,name,pass,role,status,need,prefs,grade,class_id) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id')
    .bind(mail, str(b.name, 'الاسم', 80), await hashPw(password(b.password)), role, status, need_, await readPrefs(b.prefs), str(b.grade, 'الصف', 60, false), role === 'student' ? await classByCode(c, b.class_code) : null).first<{ id: number }>()
  need(r, 'هذا البريد مسجّل من قبل. سجّل الدخول.', 409)
  if (status === 'active') await signIn(c, r!.id)
  return c.json({ status })
})
app.post('/auth/login', async c => {
  const b = await body(c), mail = email(b.email)
  await throttle(c, `login:${mail}:${ip(c)}`, 10, 900); await throttle(c, 'login:' + ip(c), 100, 900)
  const u = await c.env.DB.prepare('SELECT * FROM users WHERE email=?').bind(mail).first<User & { pass: string }>()
  const ok = await checkPw(String(b.password ?? ''), u?.pass ?? DUMMY)
  need(u && ok, 'البريد أو كلمة المرور غير صحيحة.', 401)
  need(u!.status !== 'pending', 'حسابك بانتظار موافقة الإدارة.', 403); need(u!.status === 'active', 'حسابك موقوف. تواصل مع الإدارة.', 403)
  await c.env.DB.prepare('DELETE FROM throttle WHERE key=?').bind(`login:${mail}:${ip(c)}`).run()
  await signIn(c, u!.id); return c.json({ ok: true })
})
app.post('/auth/logout', async c => {
  const t = getCookie(c, 'tj'); if (t) await c.env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(t)).run()
  deleteCookie(c, 'tj', { path: '/' }); return c.json({ ok: true })
})
app.post('/auth/forgot', async c => {
  await throttle(c, 'forgot:' + ip(c), 5, 3600)
  await c.env.DB.prepare('INSERT OR IGNORE INTO reset_requests (user_id) SELECT id FROM users WHERE email=?').bind(email((await body(c)).email)).run()
  return c.json({ ok: true })
})

/* ——— كل ما بعد هذا يتطلب الدخول ——— */
app.use(async (c, next) => { need(c.get('user'), 'سجّل الدخول أولًا.', 401); await next() })

app.patch('/me', async c => {
  const b = await body(c), u = c.get('user')
  await c.env.DB.prepare('UPDATE users SET name=?,grade=?,need=?,prefs=?,class_id=? WHERE id=?').bind(
    'name' in b ? str(b.name, 'الاسم', 80) : u.name, 'grade' in b ? str(b.grade, 'الصف', 60, false) : u.grade,
    'need' in b && b.need !== u.need ? await validNeed(c, b.need) : u.need, 'prefs' in b ? await readPrefs(b.prefs, u.prefs) : u.prefs,
    b.class_code ? await classByCode(c, b.class_code) : u.class_id, u.id).run()
  return c.json({ ok: true })
})
app.post('/me/password', async c => {
  const b = await body(c), u = c.get('user') as User & { pass: string }
  await throttle(c, 'pw:' + u.id, 10, 900)
  need(await checkPw(String(b.current ?? ''), u.pass), 'كلمة المرور الحالية غير صحيحة.')
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET pass=?,must_change=0 WHERE id=?').bind(await hashPw(password(b.password)), u.id),
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id)])
  await signIn(c, u.id); return c.json({ ok: true })
})

app.get('/home', async c => {
  const u = c.get('user')
  const o = await overview(c, u, [
    c.env.DB.prepare(`SELECT type,ref FROM events INDEXED BY events_user_day WHERE user_id=? AND type IN ('read','review','ayah') ORDER BY day DESC,id DESC LIMIT 1`).bind(u.id),
    c.env.DB.prepare(`SELECT day,COUNT(*) n FROM events WHERE user_id=? AND day>=? GROUP BY day`).bind(u.id, today(-6)),
    c.env.DB.prepare(`SELECT id,title,url,ref FROM content WHERE module='sign' AND published=1 AND ${forNeed('needs')} AND CAST(id AS TEXT) NOT IN (SELECT ref FROM events WHERE user_id=? AND type='sign') ORDER BY sort,id LIMIT 1`).bind(u.need, u.id),
    c.env.DB.prepare(`SELECT id,title,starts_at,duration,status,mode FROM live WHERE status!='ended' AND (class_id IS NULL OR class_id=?) AND starts_at>? ORDER BY status='live' DESC,starts_at LIMIT 1`).bind(u.class_id, new Date(Date.now() - 6 * 3600_000).toISOString()),
    c.env.DB.prepare('SELECT status,surah FROM recitations WHERE student_id=? AND seen=0 ORDER BY id DESC').bind(u.id),
    c.env.DB.prepare(`SELECT h.id,h.kind,h.note,f.name,f.role FROM cheers h LEFT JOIN users f ON f.id=h.from_id WHERE h.student_id=? AND h.seen=0 ORDER BY h.id DESC LIMIT 5`).bind(u.id),
    c.env.DB.prepare('SELECT COALESCE(SUM(points),0) n FROM events WHERE user_id=? AND day=?').bind(u.id, today())]), [last, week, sign, live, rep, cheers, pts] = o.rest
  return c.json({ metrics: o.metrics, tasks: o.tasks, last: last[0] ?? null, today: today(), week, sign: await allows(c, u, 'sign') ? sign[0] ?? null : null, live: live[0] ?? null, replies: rep, cheers, points: pts[0].n, goal: goalOf(JSON.parse(u.prefs)), assigned: o.assigned })
})
app.post('/cheers/seen', async c => { await c.env.DB.prepare('UPDATE cheers SET seen=1 WHERE student_id=? AND seen=0').bind(c.get('user').id).run(); return c.json({ ok: true }) })
app.get('/progress', async c => {
  const { results } = await c.env.DB.prepare(`SELECT type,ref,day FROM events WHERE user_id=?1 AND type IN ('ayah','letter','lesson','sign','word') UNION ALL SELECT type,ref,day FROM events INDEXED BY events_user_day WHERE user_id=?1 AND day=?2 AND type IN ('review','read')`).bind(c.get('user').id, today()).all<any>()
  const out: Record<string, string[]> = { ayah: [], letter: [], lesson: [], sign: [], word: [], reviewToday: [], readToday: [] }, d = today()
  for (const r of results) { if (r.type in out) out[r.type].push(r.ref); else if (r.day === d) out[r.type + 'Today'].push(r.ref) }
  return c.json(out)
})
app.post('/progress', async c => {
  const b = await body(c), u = c.get('user')
  need(u.role === 'student', 'التقدّم يُسجَّل لحسابات الطلاب فقط.', 403)
  need(!['attend', 'recite', 'game'].includes(b.type), 'هذا التقدّم يُسجَّل وحده.')
  return c.json(await record(c, u, b.type, String(b.ref ?? '')))
})
/* ——— رحلة النور وتحدي الدقيقة ——— */
app.post('/chest', async c => { const u = c.get('user'); need(u.role === 'student', 'الصندوق لحسابات الطلاب فقط.', 403); return c.json(await openChest(c, u)) })
app.get('/game', async c => c.json(Object.fromEntries((await c.env.DB.prepare('SELECT game,best FROM game_scores WHERE user_id=?').bind(c.get('user').id).all<any>()).results.map(r => [r.game, r.best]))))
app.post('/game', async c => {
  const b = await body(c), u = c.get('user'), game = String(b.game); need(u.role === 'student', 'التقدّم يُسجَّل لحسابات الطلاب فقط.', 403)
  need(Object.hasOwn(GAMES, game) && await allows(c, u, GAME_FEATURE[game]), 'اللعبة غير موجودة.'); const score = int(b.score, 'النتيجة', 0, 150)
  const old = await c.env.DB.prepare('SELECT best FROM game_scores WHERE user_id=? AND game=?').bind(u.id, game).first<{ best: number }>()
  if (score > (old?.best ?? 0)) await c.env.DB.prepare('INSERT INTO game_scores (user_id,game,best,day) VALUES (?1,?2,?3,?4) ON CONFLICT DO UPDATE SET best=MAX(best,?3),day=?4').bind(u.id, game, score, today()).run()
  return c.json({ best: Math.max(score, old?.best ?? 0), record: score > (old?.best ?? 0) && !!old, gain: score >= GAME_MIN ? await record(c, u, 'game', game) : null })
})
/* ——— عباراتي، وتدريب الصوت ——— */
app.get('/phrases', async c => c.json((await c.env.DB.prepare('SELECT id,text FROM my_phrases WHERE user_id=? ORDER BY id DESC').bind(c.get('user').id).all()).results))
app.post('/phrases', async c => {
  const u = c.get('user'), text = str((await body(c)).text, 'العبارة', 200)
  const n = await c.env.DB.prepare('SELECT COUNT(*) n FROM my_phrases WHERE user_id=?').bind(u.id).first<{ n: number }>()
  need(n!.n < 60, 'لديك 60 عبارة. احذف عبارة لا تحتاجها أولًا.')
  await c.env.DB.prepare('INSERT OR IGNORE INTO my_phrases (user_id,text) VALUES (?,?)').bind(u.id, text).run(); return c.json({ ok: true })
})
app.delete('/phrases/:id', async c => { await c.env.DB.prepare('DELETE FROM my_phrases WHERE id=? AND user_id=?').bind(c.req.param('id'), c.get('user').id).run(); return c.json({ ok: true }) })
app.get('/voice', async c => c.json((await c.env.DB.prepare('SELECT letter,level,day FROM voice_letters WHERE user_id=?').bind(c.get('user').id).all()).results))
app.post('/voice', async c => {
  const u = c.get('user'), b = await body(c), level = int(b.level, 'التقدير', 1, 3), letter = String(b.letter ?? '')
  need(u.role === 'student', 'التقدّم يُسجَّل لحسابات الطلاب فقط.', 403); need(LETTERS.includes(letter), 'اختر الحرف.'); need(await allows(c, u, 'voice'), 'هذا القسم ليس ضمن واجهتك.', 403)
  await c.env.DB.prepare('INSERT INTO voice_letters (user_id,letter,level,day) VALUES (?1,?2,?3,?4) ON CONFLICT DO UPDATE SET level=?3,day=?4').bind(u.id, letter, level, today()).run()
  return c.json(await record(c, u, 'voice', letter))
})
app.get('/media/:file', serveMedia)
app.route('/upload', uploads)
app.route('/recite', recite)
app.route('/me/guardians', guardians)
app.route('/parent', family)
app.get('/content/:module', async c => {
  const u = c.get('user')
  const all = isStaff(u); if (u.role === 'student' && !await allows(c, u, CONTENT_FEATURE[c.req.param('module')])) return c.json([])
  const q = c.env.DB.prepare(`SELECT id,title,body,data,url,ref,captions,(SELECT json_group_object(cell,url) FROM cell_media WHERE content_id=content.id) clips FROM content WHERE module=? AND published=1 ${all ? '' : 'AND ' + forNeed('needs')} ORDER BY sort,id`)
  return c.json((await (all ? q.bind(c.req.param('module')) : q.bind(c.req.param('module'), u.need)).all()).results)
})
app.get('/achievements', async c => {
  const u = c.get('user'), { list: r, rest: [ev, ch, wk] } = await badgeList(c, u.id, [c.env.DB.prepare('SELECT tilawah,hifz,makhraj,noorani,note,created_at FROM evaluations WHERE student_id=? ORDER BY id DESC LIMIT 5').bind(u.id), c.env.DB.prepare('SELECT h.id,h.kind,h.note,f.name,h.created_at FROM cheers h LEFT JOIN users f ON f.id=h.from_id WHERE h.student_id=? ORDER BY h.id DESC LIMIT 12').bind(u.id), c.env.DB.prepare('SELECT DISTINCT day FROM events WHERE user_id=? AND day>=?').bind(u.id, weekStart())])
  return c.json({ ...r, evaluations: ev, cheers: ch, week: wk.map(x => x.day), start: weekStart(), today: today() })
})
app.get('/suggestions', async c => c.json((await c.env.DB.prepare('SELECT id,kind,body,status,reply,created_at FROM suggestions WHERE user_id=? ORDER BY id DESC').bind(c.get('user').id).all()).results))
app.post('/suggestions', async c => {
  const b = await body(c), u = c.get('user'); await throttle(c, 'sug:' + u.id, 10, 3600)
  await c.env.DB.prepare('INSERT INTO suggestions (user_id,kind,body) VALUES (?,?,?)').bind(u.id, str(b.kind, 'النوع', 40), str(b.body, 'الاقتراح', 1500)).run()
  return c.json({ ok: true })
})

/* ——— الحلقات ——— */
app.get('/live', async c => {
  const u = c.get('user'), scope = u.role === 'admin' ? '1=1' : u.role === 'teacher' ? 'l.owner_id=?1 OR l.class_id IN (SELECT id FROM classes WHERE teacher_id=?1)' : 'l.class_id IS NULL OR l.class_id=(SELECT class_id FROM users WHERE id=?1)'
  const q = c.env.DB.prepare(`SELECT l.id,l.title,l.description,l.starts_at,l.duration,l.mode,l.status,o.name teacher FROM live l LEFT JOIN users o ON o.id=l.owner_id WHERE (${scope}) ORDER BY l.status='live' DESC,l.starts_at DESC LIMIT 60`)
  return c.json((await (u.role === 'admin' ? q : q.bind(u.id)).all()).results)
})
async function room(c: C) {
  const u = c.get('user')
  const l = await c.env.DB.prepare('SELECT l.*,k.teacher_id class_teacher,o.name teacher FROM live l LEFT JOIN classes k ON k.id=l.class_id LEFT JOIN users o ON o.id=l.owner_id WHERE l.id=?').bind(c.req.param('id')).first<any>()
  const host = !!l && (u.role === 'admin' || (u.role === 'teacher' && (l.owner_id === u.id || l.class_teacher === u.id)))
  need(l && (host || (u.role === 'student' && (l.class_id === null || l.class_id === u.class_id))), 'الحلقة غير موجودة.', 404)
  return { l, host, u }
}
app.get('/live/:id', async c => {
  const { l, host, u } = await room(c), now = Math.floor(Date.now() / 1000)
  let me = await c.env.DB.prepare('SELECT hand,reaction,message,seen_at FROM live_people WHERE live_id=? AND user_id=?').bind(l.id, u.id).first<any>()
  // الغرفة تسأل كل ثوانٍ، فالحضور يُسجَّل مرة، وعلامة الوجود كل 10 ثوانٍ
  if (!host && l.status === 'live' && (!me || now - me.seen_at >= 10)) {
    if (!me) await record(c, u, 'attend', String(l.id))
    await c.env.DB.prepare('INSERT INTO live_people (live_id,user_id,seen_at) VALUES (?1,?2,?3) ON CONFLICT DO UPDATE SET seen_at=?3').bind(l.id, u.id, now).run()
    me ??= { hand: 0, reaction: '', message: '' }
  }
  // أسماء الحاضرين وإشاراتهم للمعلم فقط
  const people = host ? (await c.env.DB.prepare('SELECT u.id,u.name,u.need,p.hand,p.reaction,p.message,COALESCE(r.cam,0) cam,COALESCE(r.mic,0) mic FROM live_people p JOIN users u ON u.id=p.user_id LEFT JOIN live_rtc r ON r.live_id=p.live_id AND r.user_id=p.user_id WHERE p.live_id=? AND p.seen_at>? ORDER BY p.message!=\'\' DESC,p.hand DESC,u.name').bind(l.id, now - 25).all()).results : []
  if (host && l.cast_info && now - l.cast_at >= 15 && JSON.parse(l.cast_info).by === u.id) await c.env.DB.prepare('UPDATE live SET cast_at=? WHERE id=?').bind(now, l.id).run()
  // بث انقطع صاحبه أكثر من دقيقة وربع يعدّ متوقفًا
  const cast = l.status === 'live' && l.cast_info && (host || now - l.cast_at < 75) ? JSON.parse(l.cast_info) : null
  const rtc = !cast ? null : host ? cast.by !== u.id ? [] : (await c.env.DB.prepare("SELECT user_id,oid,offer FROM live_rtc WHERE live_id=? AND cast_id=? AND answer=''").bind(l.id, cast.id).all()).results
    : await c.env.DB.prepare('SELECT oid,answer FROM live_rtc WHERE live_id=? AND user_id=? AND cast_id=?').bind(l.id, u.id, cast.id).first()
  return c.json({ cast, rtc, id: l.id, title: l.title, description: l.description, teacher: l.teacher, starts_at: l.starts_at, duration: l.duration, mode: l.mode, status: l.status, board: l.board, caption: l.caption, host, me, people })
})
app.post('/live/:id/signal', async c => {
  const { l, host, u } = await room(c), b = await body(c); need(!host && l.status === 'live', 'الحلقة ليست مباشرة الآن.')
  const reaction = ['', 'ok', 'repeat', 'slow'].includes(b.reaction) ? b.reaction : ''
  await c.env.DB.prepare('INSERT INTO live_people (live_id,user_id,hand,reaction,seen_at,message) VALUES (?1,?2,?3,?4,?5,COALESCE(?6,\'\')) ON CONFLICT DO UPDATE SET hand=?3,reaction=?4,seen_at=?5,message=COALESCE(?6,message)').bind(l.id, u.id, b.hand ? 1 : 0, reaction, Math.floor(Date.now() / 1000), 'message' in b ? str(b.message, 'رسالتك', 200, false) : null).run()
  return c.json({ ok: true })
})
/* البث: المعلم يعلن بثًا، وكل طالب يرسل عرض اتصال، والمعلم يجيبه */
const SDP = 40000, sdp = (v: unknown) => { need(typeof v === 'string' && v.startsWith('v=0') && v.length < SDP, 'بيانات الاتصال غير صحيحة.'); return v as string }
app.get('/live/:id/ice', async c => {
  const { l } = await room(c), stun = [{ urls: 'stun:stun.cloudflare.com:3478' }], { TURN_KEY_ID: id, TURN_KEY_API_TOKEN: key } = c.env
  need(l.status === 'live', 'الحلقة ليست مباشرة الآن.')
  if (id && key) try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: '{"ttl":14400}' })
    if (r.ok) return c.json(((await r.json()) as any).iceServers)
    console.error('turn', r.status)
  } catch (e) { console.error('turn', e) }
  return c.json(stun)
})
app.post('/live/:id/cast', async c => {
  const { l, host, u } = await room(c), b = await body(c); need(host, 'هذا الإجراء للمعلم.', 403)
  if (!b.id) { await c.env.DB.batch([c.env.DB.prepare("UPDATE live SET cast_info='' WHERE id=?").bind(l.id), c.env.DB.prepare('DELETE FROM live_rtc WHERE live_id=?').bind(l.id)]); return c.json({ ok: true }) }
  need(l.status === 'live', 'ابدأ الحلقة أولًا.')
  await c.env.DB.prepare('UPDATE live SET cast_info=?,cast_at=? WHERE id=?').bind(JSON.stringify({ id: str(b.id, 'البث', 40), by: u.id, cam: !!b.cam, mic: !!b.mic, screen: !!b.screen }), Math.floor(Date.now() / 1000), l.id).run()
  return c.json({ ok: true })
})
app.post('/live/:id/offer', async c => {
  const { l, host, u } = await room(c), b = await body(c); need(!host && l.status === 'live' && l.cast_info, 'لا يوجد بث الآن.')
  need(JSON.parse(l.cast_info).id === b.cast, 'تغيّر البث. انتظر لحظة.')
  await c.env.DB.prepare("INSERT INTO live_rtc (live_id,user_id,cast_id,oid,offer) VALUES (?1,?2,?3,?4,?5) ON CONFLICT DO UPDATE SET cast_id=?3,oid=?4,offer=?5,answer=''").bind(l.id, u.id, b.cast, str(b.oid, 'الاتصال', 40), sdp(b.offer)).run()
  return c.json({ ok: true })
})
app.post('/live/:id/answer', async c => {
  const { l, host } = await room(c), b = await body(c); need(host, 'هذا الإجراء للمعلم.', 403)
  await c.env.DB.prepare('UPDATE live_rtc SET answer=? WHERE live_id=? AND user_id=? AND oid=?').bind(sdp(b.answer), l.id, int(b.user, 'الطالب', 1, 1e12), str(b.oid, 'الاتصال', 40)).run()
  return c.json({ ok: true })
})
app.post('/live/:id/mycam', async c => {
  const { l, host, u } = await room(c), b = await body(c); need(!host && l.status === 'live', 'الحلقة ليست مباشرة الآن.')
  await c.env.DB.prepare('UPDATE live_rtc SET cam=?,mic=? WHERE live_id=? AND user_id=?').bind(b.cam ? 1 : 0, b.mic ? 1 : 0, l.id, u.id).run()
  return c.json({ ok: true })
})
app.post('/live/:id/host', async c => {
  const { l, host } = await room(c), b = await body(c); need(host, 'هذا الإجراء للمعلم.', 403)
  if ('board' in b) await c.env.DB.prepare('UPDATE live SET board=? WHERE id=?').bind(str(b.board, 'نص السبورة', 1000, false), l.id).run()
  if ('caption' in b) await c.env.DB.prepare('UPDATE live SET caption=? WHERE id=?').bind(str(b.caption, 'النص', 400, false), l.id).run()
  if (b.status === 'ended') await c.env.DB.batch([c.env.DB.prepare(`UPDATE live SET caption='',cast_info='' WHERE id=?`).bind(l.id), c.env.DB.prepare('DELETE FROM live_rtc WHERE live_id=?').bind(l.id), c.env.DB.prepare(`UPDATE live_people SET message='' WHERE live_id=?`).bind(l.id)])
  if (['scheduled', 'live', 'ended'].includes(b.status)) await c.env.DB.prepare('UPDATE live SET status=? WHERE id=?').bind(b.status, l.id).run()
  if (b.clear) await c.env.DB.prepare(`UPDATE live_people SET hand=0,reaction='',message='' WHERE live_id=?${b.clear === true ? '' : ' AND user_id=' + int(b.clear, 'الطالب', 1, 1e12)}`).bind(l.id).run()
  return c.json({ ok: true })
})

app.route('/staff', staff)
export default { fetch: app.fetch, scheduled: (_: unknown, env: Env['Bindings'], ctx: ExecutionContext) => ctx.waitUntil(sweep(env)) }
