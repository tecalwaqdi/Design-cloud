// يتطلب خادمًا محليًا بقاعدة جديدة: npm run dev
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { client } from './client.mjs'
const key = process.env.SETUP_KEY ?? 'local-setup-key', id = Date.now(), mail = n => `${n}${id}@example.test`, pw = 'password-123'
const [admin, t1, t2, s1, s2, anon] = Array.from({ length: 6 }, client)
const reg = (c, n, x = {}) => c('/auth/register', 'POST', { name: n, email: mail(n), password: pw, need: 'deaf', consent: true, ...x })
let users, k1

test('الإعداد يتطلب المفتاح ولا يتكرر', async () => {
  assert.equal((await anon('/auth/setup', 'POST', { key: 'x', name: 'a', email: mail('x'), password: pw })).s, 403)
  const r = await admin('/auth/setup', 'POST', { key, name: 'مدير', email: 'admin@example.test', password: pw })
  if (r.s !== 200) assert.equal((await admin('/auth/login', 'POST', { email: 'admin@example.test', password: pw })).s, 200)
  assert.equal((await anon('/auth/setup', 'POST', { key, name: 'a', email: mail('y'), password: pw })).s, 409)
})
test('التسجيل: الموافقة والاحتياج والدور', async () => {
  assert.equal((await reg(anon, 'n', { consent: false })).s, 400); assert.equal((await reg(anon, 'n', { need: 'zzz' })).s, 400); assert.equal((await reg(anon, 'n', { need: '' })).s, 400, 'النوع إجباري'); assert.equal((await reg(anon, 'n', { need: 'lowsense' })).s, 400)
  assert.equal((await reg(s1, 'student1', { role: 'admin' })).d.status, 'active')
  assert.equal((await s1('/boot')).d.user.role, 'student', 'لا يمنح نفسه دور المدير')
  await reg(s2, 'student2', { need: 'mute' }); assert.equal((await reg(t1, 'teacher1', { role: 'teacher' })).d.status, 'pending'); await reg(t2, 'teacher2', { role: 'teacher' })
  assert.equal((await t1('/auth/login', 'POST', { email: mail('teacher1'), password: pw })).s, 403)
  assert.equal((await reg(anon, 'student1')).s, 409)
})
test('المدير يفعّل المعلمين ويربط الفصول', async () => {
  users = Object.fromEntries((await admin('/staff/users')).d.map(u => [u.email, u]))
  for (const [n, c] of [['teacher1', t1], ['teacher2', t2]]) { assert.equal((await admin('/staff/users/' + users[mail(n)].id, 'PUT', { ...users[mail(n)], status: 'active' })).s, 200); assert.equal((await c('/auth/login', 'POST', { email: mail(n), password: pw })).s, 200) }
  const code = 'c' + id % 1e8; k1 = (await admin('/staff/t/classes', 'POST', { name: 'فصل', code, teacher_id: users[mail('teacher1')].id })).d.id
  assert.equal((await admin('/staff/t/classes', 'POST', { name: 'مكرر', code })).s, 409)
  assert.equal((await s1('/me', 'PATCH', { class_code: code })).s, 200)
})
test('عزل الصلاحيات', async () => {
  const sid = users[mail('student1')].id, sid2 = users[mail('student2')].id
  assert.equal((await anon('/home')).s, 401)
  for (const p of ['/staff/users', '/staff/reports', '/staff/t/content', '/staff/settings']) assert.equal((await s1(p)).s, 403, p)
  for (const p of ['/staff/settings', '/staff/audit', '/staff/t/tasks', '/staff/suggestions']) assert.equal((await t1(p)).s, 403, p)
  assert.equal((await t1('/staff/users/' + sid, 'DELETE')).s, 403)
  assert.equal((await t1('/staff/students/' + sid)).s, 200); assert.equal((await t2('/staff/students/' + sid)).s, 404); assert.equal((await t1('/staff/students/' + sid2)).s, 404)
  assert.deepEqual((await t1('/staff/users')).d.map(u => u.id), [sid]); assert.equal((await t2('/staff/reports')).d.rows.length, 0)
  assert.equal((await t2('/staff/reports?class=' + k1)).d.rows.length, 0)
  assert.equal((await s1('/progress', 'POST', { type: 'read', ref: '1' }, { origin: 'https://evil.example' })).s, 403)
  assert.equal((await admin('/staff/t/users')).s, 404); assert.equal((await admin('/staff/t/constructor')).s, 404)
  assert.ok(!JSON.stringify((await admin('/staff/users')).d).includes('"pass"')); assert.ok(!('pass' in (await s1('/boot')).d.user))
})
test('النقاط لا تتكرر والمهام والشارات تُمنح وحدها', async () => {
  const p = (type, ref) => s1('/progress', 'POST', { type, ref })
  const a = await p('ayah', '112:1'); assert.equal(a.d.gained, 30); assert.deepEqual(a.d.badges, ['البداية'])
  assert.equal((await p('ayah', '112:1')).d.gained, 0)
  const b = await p('ayah', '112:2'); assert.equal(b.d.gained, 40); assert.deepEqual(b.d.tasks, ['أتقن آيتين جديدتين'])
  for (const [t, r] of [['ayah', '112:5'], ['ayah', '2:1'], ['letter', 'x'], ['task', '1'], ['attend', '1'], ['lesson', '9999'], ['read', '01'], ['toString', '1']]) assert.equal((await p(t, r)).s, 400, t + r)
  for (let i = 1; i <= 7; i++) await p('ayah', '1:' + i)
  const d = (await s1('/achievements')).d; assert.ok(d.badges.find(x => x.title === 'حافظ الفاتحة').earned); assert.equal(d.metrics.streak, 1)
  assert.equal((await t1('/progress', 'POST', { type: 'read', ref: '1' })).s, 403)
})
test('المحتوى يصل لمن وُجّه إليه، والروابط آمنة', async () => {
  const c = { module: 'enrich', title: 'للصم', needs: ['deaf'], published: true, url: '' }
  assert.equal((await t1('/staff/t/content', 'POST', { ...c, url: 'javascript:alert(1)' })).s, 400)
  const r = await t1('/staff/t/content', 'POST', c); assert.equal(r.s, 200)
  const has = async x => (await x('/content/enrich')).d.some(y => y.id === r.d.id); assert.ok(await has(s1)); assert.ok(!await has(s2))
  assert.equal((await t2('/staff/t/content/' + r.d.id, 'PUT', c)).s, 409); assert.equal((await t2('/staff/t/content/' + r.d.id, 'DELETE')).s, 404); assert.equal((await t1('/staff/t/content/' + r.d.id, 'DELETE')).s, 200)
})
test('الحلقة: الحضور بعد البدء، والإشارات للمعلم فقط', async () => {
  const l = { title: 'حلقة', class_id: k1, starts_at: new Date().toISOString(), duration: 30 }
  assert.equal((await t2('/staff/t/live', 'POST', l)).s, 400); const i = (await t1('/staff/t/live', 'POST', l)).d.id
  assert.equal('url' in (await s1('/live/' + i)).d, false); assert.equal((await s2('/live/' + i)).s, 404); assert.equal((await s1(`/live/${i}/host`, 'POST', { status: 'live' })).s, 403)
  await t1(`/live/${i}/host`, 'POST', { status: 'live', board: 'بسم الله' }); const r = await s1('/live/' + i); assert.equal(r.d.board, 'بسم الله'); assert.deepEqual(r.d.people, [])
  await s1(`/live/${i}/signal`, 'POST', { hand: true, reaction: 'repeat' }); const h = (await t1('/live/' + i)).d.people; assert.equal(h.length, 1); assert.equal(h[0].hand, 1)
  assert.equal((await t1('/staff/reports')).d.types.attend, 1); await t1(`/live/${i}/host`, 'POST', { status: 'ended' })
})
test('التقييم والتقارير والإعدادات', async () => {
  const sid = users[mail('student1')].id
  assert.equal((await t1(`/staff/students/${sid}/evaluations`, 'POST', { hifz: 6 })).s, 400); assert.equal((await t1(`/staff/students/${sid}/evaluations`, 'POST', { hifz: 5, note: 'أحسنت' })).s, 200)
  assert.equal((await s1('/achievements')).d.evaluations[0].hifz, 5); assert.equal((await t1('/staff/reports')).d.rows[0].ayah, 9)
  assert.equal((await admin('/staff/settings', 'PUT', { color: '#FFFF00' })).s, 400); assert.equal((await admin('/staff/reports?from=2020-01-01')).s, 400)
  await admin('/staff/settings', 'PUT', { registration_open: false }); assert.equal((await reg(anon, 'late')).s, 403); await admin('/staff/settings', 'PUT', { registration_open: true })
  assert.equal((await admin('/staff/overview')).s, 200); assert.equal((await t1('/staff/overview')).d.students, 1)
})
test('كلمة المرور المؤقتة والإيقاف والحذف', async () => {
  const u = users[mail('student2')], me = (await admin('/boot')).d.user
  await anon('/auth/forgot', 'POST', { email: u.email }); assert.equal((await admin('/staff/users')).d.find(x => x.id === u.id).reset, 1)
  const p = (await admin(`/staff/users/${u.id}/reset`, 'POST', {})).d.password; assert.equal((await s2('/home')).s, 401)
  assert.equal((await s2('/auth/login', 'POST', { email: u.email, password: p })).s, 200); assert.ok((await s2('/boot')).d.user.must_change)
  await admin('/staff/users/' + u.id, 'PUT', { ...u, status: 'disabled' }); assert.equal((await s2('/home')).s, 401)
  assert.equal((await admin('/staff/users/' + me.id, 'DELETE')).s, 400); assert.equal((await admin('/staff/users/' + u.id, 'DELETE')).s, 200)
})
test('رفع المقاطع: الصلاحية والنوع والتجزئة والتشغيل الجزئي', async () => {
  const size = 8 * 1024 * 1024 + 1000, data = new Uint8Array(size).map((_, i) => i % 251), up = { name: 'a.mp4', type: 'video/mp4', size }
  assert.equal((await anon('/upload', 'POST', up)).s, 401); assert.equal((await t1('/upload', 'POST', { ...up, type: 'text/html' })).s, 400); assert.equal((await t1('/upload', 'POST', { ...up, size: 1e9 })).s, 400)
  const m = (await t1('/upload', 'POST', up)).d.id, part = (c, n, b) => c.raw(`/upload/${m}/${n}`, { method: 'PUT', body: b })
  assert.equal((await part(t2, 1, data.slice(0, 8388608))).status, 404); assert.equal((await part(t1, 1, data.slice(0, 100))).status, 400)
  const parts = [await (await part(t1, 1, data.slice(0, 8388608))).json(), await (await part(t1, 2, data.slice(8388608))).json()]
  assert.equal((await t1('/staff/t/content', 'POST', { module: 'enrich', title: 'x', url: `/api/media/${m}.mp4` })).s, 400, 'غير مكتمل')
  const { url } = (await t1(`/upload/${m}/done`, 'POST', { parts })).d, path = url.replace('/api', '')
  assert.equal((await anon(path)).s, 401); assert.equal((await s1.raw(path + 'x')).status, 404)
  const all = await s1.raw(path); assert.equal(all.headers.get('content-type'), 'video/mp4'); assert.deepEqual(new Uint8Array(await all.arrayBuffer()), data)
  const r = await s1.raw(path, { headers: { range: 'bytes=100-199' } }); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), `bytes 100-199/${size}`); assert.deepEqual(new Uint8Array(await r.arrayBuffer()), data.slice(100, 200))
  assert.equal((await s1.raw(path, { headers: { range: `bytes=${size}-` } })).status, 416)
  assert.equal((await t1('/staff/t/content', 'POST', { module: 'enrich', title: 'مرفوع', url, needs: [], published: true })).s, 200)
  assert.ok((await s1('/content/enrich')).d.some(x => x.url === url))
})
test('الروابط التي لا تعمل داخل المنصة تُرفض', async () => {
  const add = url => admin('/staff/t/content', 'POST', { module: 'sign', title: 'x', url, needs: [], published: false })
  for (const u of ['https://example.com/page', 'https://youtube.com/@channel', 'https://x.com/a/status/1', 'http://a.test/a.mp4', '/api/media/99999.mp4']) assert.equal((await add(u)).s, 400, u)
  for (const u of ['https://youtu.be/abcdefghijk?t=5', 'https://www.youtube.com/shorts/abcdefghijk', 'https://m.youtube.com/watch?v=abcdefghijk', 'https://vimeo.com/123456789', 'https://drive.google.com/file/d/abc/view?usp=sharing', 'https://www.tiktok.com/@a/video/123', 'https://cdn.test/a.mp4?x=1']) { const r = await add(u); assert.equal(r.s, 200, u); await admin('/staff/t/content/' + r.d.id, 'DELETE') }
})
test('أصوات بطاقات النورانية', async () => {
  const l = (await admin('/staff/t/content')).d.find(x => x.title === 'الحركات الثلاث'), size = 50, m = (await admin('/upload', 'POST', { name: 'v', type: 'audio/webm', size })).d.id
  const p = await (await admin.raw(`/upload/${m}/1`, { method: 'PUT', body: new Uint8Array(size) })).json(), { url } = (await admin(`/upload/${m}/done`, 'POST', { parts: [p] })).d
  assert.equal((await admin('/staff/cells/' + l.id, 'PUT', { cell: 'x', url })).s, 400); assert.equal((await t1('/staff/cells/' + l.id)).s, 404); assert.equal((await admin('/staff/cells/' + l.id, 'PUT', { cell: 'بَ', url })).s, 200)
  assert.equal(JSON.parse((await s1('/content/noorani')).d.find(x => x.id === l.id).clips)['بَ'], url)
})
const clip = async (c, size = 50, type = 'video/webm', extra = {}) => { const m = (await c('/upload', 'POST', { name: 'v', type, size, ...extra })).d.id, p = await (await c.raw(`/upload/${m}/1`, { method: 'PUT', body: new Uint8Array(size) })).json(); return (await c(`/upload/${m}/done`, 'POST', { parts: [p] })).d.url }
const file = (c, url) => c.raw(url.replace('/api', '')).then(async r => { await r.arrayBuffer(); return r.status })
const [p1, p2, s3] = [client(), client(), client()]
test('التسميع: خاص، ويراجعه معلم الطالب فقط', async () => {
  await reg(s3, 'student3'); await reg(p1, 'parent1', { role: 'parent' }); await reg(p2, 'parent2', { role: 'parent' })
  assert.equal((await p1('/upload', 'POST', { name: 'v', type: 'video/webm', size: 5 })).s, 403); assert.equal((await s1('/upload', 'POST', { name: 'v', type: 'image/png', size: 5 })).s, 400); assert.equal((await s1('/upload', 'POST', { name: 'v', type: 'video/webm', size: 2e8 })).s, 400)
  const url = await clip(s1), send = (c, x = {}) => c('/recite', 'POST', { surah: 112, from: 1, to: 4, url, ...x })
  assert.equal((await send(s1, { to: 5 })).s, 400); assert.equal((await send(s1, { from: 3, to: 2 })).s, 400); assert.equal((await send(s1, { url: 'https://youtu.be/abcdefghijk' })).s, 400)
  assert.equal((await send(s3)).s, 400, 'لا يرسل مقطع غيره'); assert.equal((await send(t1)).s, 403)
  assert.equal((await t1('/staff/t/content', 'POST', { module: 'enrich', title: 'x', url })).s, 400, 'لا يُنشر مقطع الطالب في المحتوى')
  const id = (await send(s1)).d.id
  assert.deepEqual([await file(s1, url), await file(t1, url), await file(admin, url), await file(t2, url), await file(s3, url), await file(p1, url), await file(anon, url)], [200, 200, 200, 404, 404, 404, 401])
  assert.deepEqual((await s3('/recite')).d, []); assert.deepEqual((await t2('/recite')).d, []); assert.equal((await t1('/recite?new=1')).d.length, 1); assert.equal((await t1('/staff/overview')).d.recitations, 1)
  const rv = (c, b) => c(`/recite/${id}/review`, 'POST', b)
  assert.equal((await rv(s1, { status: 'ok' })).s, 403); assert.equal((await rv(t2, { status: 'ok' })).s, 404); assert.equal((await rv(t1, { status: 'again' })).s, 400)
  assert.equal((await s1('/progress', 'POST', { type: 'recite', ref: '112:1-4' })).s, 400, 'لا يمنح نفسه القبول')
  const reply = await clip(t1, 60, 'video/webm', { private: true }); assert.equal(await file(s1, reply), 404)
  assert.equal((await rv(t1, { status: 'again', reply_url: reply, marks: [{ t: 9.7, text: 'هنا' }, { t: 2, text: 'أولًا' }] })).s, 200); assert.equal(await file(s1, reply), 200); assert.equal(await file(s3, reply), 404)
  assert.equal((await s1('/home')).d.replies.length, 1); const r = (await s1('/recite')).d[0]; assert.equal(r.status, 'again'); assert.deepEqual(JSON.parse(r.marks).map(x => x.t), [2, 9]); assert.equal((await s1('/home')).d.replies.length, 0)
  const pts = async () => (await s1('/home')).d.metrics, a = await pts(); await rv(t1, { status: 'ok', reply: 'أحسنت' }); const b = await pts(); assert.equal(b.recite, 1); assert.ok(b.points > a.points); await rv(t1, { status: 'ok' }); assert.equal((await pts()).points, b.points)
  assert.equal(await file(t1, reply), 404, 'الرد المستبدل حُذف')
})
test('ولي الأمر يرى أبناءه فقط، وبرمز يُستعمل مرة', async () => {
  const sid = users[mail('student1')].id
  assert.equal((await p1('/staff/users')).s, 403); assert.equal((await s1('/parent/children')).s, 403); assert.deepEqual((await p1('/parent/children')).d, []); assert.equal((await p1('/parent/children/' + sid)).s, 404); assert.equal((await p1('/progress', 'POST', { type: 'read', ref: '1' })).s, 403)
  const old = (await s1('/me/guardians/code', 'POST', {})).d.code, code = (await s1('/me/guardians/code', 'POST', {})).d.code
  assert.equal((await p1('/parent/link', 'POST', { code: old })).s, 400); assert.equal((await p1('/parent/link', 'POST', { code })).d.id, sid); assert.equal((await p2('/parent/link', 'POST', { code })).s, 400)
  const d = (await p1('/parent/children/' + sid)).d; assert.equal(d.cur.types.recite, 1); assert.equal(d.cur.types.ayah, 9); assert.equal(d.cur.days.length, 1); assert.ok(!JSON.stringify(d).includes('"pass"')); assert.deepEqual((await p1(`/parent/children/${sid}?back=1`)).d.cur.days, [])
  const r = (await p1('/recite')).d; assert.equal(r.length, 1); assert.equal(await file(p1, r[0].url), 200); assert.equal(await file(p2, r[0].url), 404); assert.equal((await p1('/recite/' + r[0].id, 'DELETE')).s, 403)
  const g = (await s1('/me/guardians')).d; assert.equal(g.length, 1); assert.equal((await t1('/staff/students/' + sid)).d.guardians.length, 1); await s1('/me/guardians/' + g[0].id, 'DELETE'); assert.equal((await p1('/parent/children/' + sid)).s, 404); assert.equal(await file(p1, r[0].url), 404)
  const u = (await admin('/staff/users')).d.find(x => x.email === mail('parent2')); assert.equal((await admin('/staff/users/' + u.id, 'PUT', { ...u, children: [sid] })).s, 200); assert.equal((await p2('/parent/children')).d.length, 1)
})
test('قاموس الإشارة، وحذف المقاطع مع أصحابها', async () => {
  const w = { module: 'dict', title: 'الرحمن', data: 'ٱلرَّحۡمَٰنِ', url: 'https://youtu.be/abcdefghijk', needs: [], published: true }
  assert.equal((await admin('/staff/t/content', 'POST', { ...w, url: '' })).s, 400)
  const id = (await admin('/staff/t/content', 'POST', w)).d.id; assert.ok((await s1('/content/dict')).d.some(x => x.id === id)); assert.ok((await s1('/progress', 'POST', { type: 'word', ref: String(id) })).d.gained >= 5); assert.equal((await s1('/progress', 'POST', { type: 'sign', ref: String(id) })).s, 400)
  const r = (await s1('/recite')).d[0]; assert.equal((await s3('/recite/' + r.id, 'DELETE')).s, 404); assert.equal((await s1('/recite/' + r.id, 'DELETE')).s, 200); assert.equal(await file(s1, r.url), 404)
  const url = await clip(s3); await s3('/recite', 'POST', { surah: 1, from: 1, to: 1, url }); assert.equal(await file(admin, url), 200)
  const u = (await admin('/staff/users')).d.find(x => x.email === mail('student3')); await admin('/staff/users/' + u.id, 'DELETE'); assert.equal(await file(admin, url), 404)
})
test('حد محاولات الدخول', async () => { let r; for (let i = 0; i < 11; i++) r = await anon('/auth/login', 'POST', { email: mail('none'), password: 'x' }); assert.equal(r.s, 429) })
test('ضعف السمع والنطق: تدريب الصوت، وعباراتي، والتسميع باللمس، والحلقة بالكتابة', async () => {
  const v = client(); await reg(v, 'student-voice', { need: 'mute' })
  const n = (await s1('/boot')).d.needs, f = k => n.find(x => x.key === k).features
  assert.deepEqual(n.map(x => x.key), ['deaf', 'mute']); assert.ok(['audio', 'aac'].every(x => f('mute').includes(x))); assert.ok(['sign', 'aac'].every(x => f('deaf').includes(x))); assert.ok(!f('deaf').includes('audio'))
  assert.equal((await v('/voice', 'POST', { letter: 'x', level: 1 })).s, 400); assert.equal((await v('/voice', 'POST', { letter: 'ر', level: 4 })).s, 400); assert.equal((await t1('/voice', 'POST', { letter: 'ر', level: 1 })).s, 403)
  assert.ok((await v('/voice', 'POST', { letter: 'ر', level: 3 })).d.gained >= 10); assert.equal((await v('/voice', 'POST', { letter: 'ر', level: 2 })).d.gained, 0); assert.equal((await v('/voice')).d[0].level, 2)
  const sid = users[mail('student1')].id; const vid = (await v('/boot')).d.user.id; assert.deepEqual((await admin('/staff/students/' + vid)).d.voice, [{ letter: 'ر', level: 2 }])
  const task = { title: 'مهمة', target: 1, points: 5 }; assert.equal((await admin(`/staff/students/${sid}/tasks`, 'POST', { ...task, event_type: 'voice' })).s, 400); assert.equal((await admin(`/staff/students/${vid}/tasks`, 'POST', { ...task, event_type: 'voice' })).s, 200)
  await s1('/phrases', 'POST', { text: 'عبارتي' }); await s1('/phrases', 'POST', { text: 'عبارتي' }); const p = (await s1('/phrases')).d; assert.equal(p.length, 1)
  await t1('/phrases/' + p[0].id, 'DELETE'); assert.equal((await s1('/phrases')).d.length, 1, 'لا يحذف عبارة غيره'); assert.deepEqual((await t1('/phrases')).d, []); await s1('/phrases/' + p[0].id, 'DELETE'); assert.equal((await s1('/phrases')).d.length, 0)
  const send = x => s1('/recite', 'POST', { surah: 112, from: 1, to: 4, ...x })
  assert.equal((await send({})).s, 400); assert.equal((await send({ touch: { wrong: -1, words: 5 } })).s, 400); assert.equal((await send({ touch: { wrong: 0, words: 5, hard: [9] } })).s, 400)
  const id = (await send({ touch: { wrong: 2, words: 15, hard: [3] }, note: 'الآية الثالثة صعبة' })).d.id, r = (await t1('/recite')).d.find(x => x.id === id)
  assert.equal(r.url, ''); assert.equal(JSON.parse(r.touch).wrong, 2); assert.equal(r.note, 'الآية الثالثة صعبة'); assert.equal((await t1(`/recite/${id}/review`, 'POST', { status: 'ok' })).s, 200); assert.equal((await s1('/recite/' + id, 'DELETE')).s, 200)
  const l = (await admin('/staff/t/live', 'POST', { title: 'كتابة', class_id: null, starts_at: new Date().toISOString(), duration: 30 })).d.id, host = b => admin(`/live/${l}/host`, 'POST', b), sig = b => s1(`/live/${l}/signal`, 'POST', b), who = async () => (await admin('/live/' + l)).d.people.find(x => x.id === sid)
  await host({ status: 'live' }); await s1('/live/' + l); assert.equal((await s1(`/live/${l}/host`, 'POST', { caption: 'x' })).s, 403); await host({ caption: 'مرحبًا بكم' }); assert.equal((await s1('/live/' + l)).d.caption, 'مرحبًا بكم')
  await sig({ hand: true, message: 'عندي سؤال' }); await sig({ hand: true, reaction: 'ok' }); assert.equal((await who()).message, 'عندي سؤال', 'التفاعل لا يمسح الرسالة'); await host({ clear: sid }); assert.equal((await who()).message, '')
  await host({ status: 'ended' }); assert.equal((await admin('/live/' + l)).d.caption, '')
})
test('التحفيز: مهمة خاصة، وهدية، وهدف، وتشجيع', async () => {
  const c = client(); await reg(c, 'student4', { need: 'mute' }); const code = (await admin('/staff/t/classes')).d.find(x => x.id === k1).code; await c('/me', 'PATCH', { class_code: code, prefs: { goal: 15 } })
  assert.equal((await c('/boot')).d.user.prefs.goal, 15); await c('/me', 'PATCH', { prefs: { features: { flash: true } } }); const pf = (await c('/boot')).d.user.prefs; assert.equal(pf.goal, 15, 'لا يضيع الهدف'); await c('/me', 'PATCH', { prefs: { goal: 30 } }); assert.equal((await c('/boot')).d.user.prefs.features.flash, true); await c('/me', 'PATCH', { prefs: { goal: 15 } })
  const sid = (await admin('/staff/users')).d.find(x => x.email === mail('student4')).id, T = `/staff/students/${sid}`, task = { title: 'أتقن آية من الإخلاص', event_type: 'ayah', target: 1, points: 25 }
  assert.equal((await t2(T + '/tasks', 'POST', task)).s, 404); assert.equal((await c(T + '/tasks', 'POST', task)).s, 403); assert.equal((await t1(T + '/tasks', 'POST', { ...task, event_type: 'x' })).s, 400); assert.equal((await t1(T + '/tasks', 'POST', task)).s, 200)
  assert.equal((await c('/home')).d.assigned[0].done, 0)
  const p = (type, ref) => c('/progress', 'POST', { type, ref }).then(r => r.d), a = await p('ayah', '112:1'); assert.ok(a.tasks.includes(task.title)); assert.equal(a.goal, true); assert.equal(a.gift, 0)
  assert.equal((await p('ayah', '112:2')).tasks.includes(task.title), false, 'لا تُحتسب مرتين'); await p('read', '1'); await p('letter', 'ب'); const g = await p('letter', 'ت'); assert.equal(g.gift, 1); assert.equal(g.goal, false); assert.equal((await p('letter', 'ث')).gift, 0)
  const h = (await c('/home')).d; assert.equal(h.metrics.points, (await c('/achievements')).d.metrics.points); assert.equal(h.points, h.metrics.points); assert.equal(h.metrics.gift, 1)
  assert.equal((await t2(T + '/cheers', 'POST', { kind: 'star' })).s, 404); assert.equal((await t1(T + '/cheers', 'POST', { kind: 'x' })).s, 400); assert.equal((await t1(T + '/cheers', 'POST', { kind: 'star', note: 'رائع' })).s, 200); assert.equal((await p1(`/parent/children/${sid}/cheers`, 'POST', { kind: 'heart' })).s, 404)
  assert.equal((await c('/home')).d.cheers[0].note, 'رائع'); await c('/cheers/seen', 'POST', {}); assert.equal((await c('/home')).d.cheers.length, 0); assert.equal((await c('/achievements')).d.cheers.length, 1)
})

test('البث المباشر: المعلم وحده يبث، والطالب لا يرى إلا اتصاله، ويُنظَّف عند الإنهاء', async () => {
  const l = (await admin('/staff/t/live', 'POST', { title: 'بث', class_id: null, starts_at: new Date().toISOString(), duration: 30 })).d.id, p = (w, k, b) => w(`/live/${l}/${k}`, 'POST', b), v = 'v=0\r\nx\r\n'
  assert.equal((await p(admin, 'cast', { id: 'c1', cam: true })).s, 400); await p(admin, 'host', { status: 'live' })
  assert.equal((await p(s1, 'cast', { id: 'c1' })).s, 403); assert.equal((await p(s1, 'offer', { cast: 'c1', oid: 'o1', offer: v })).s, 400)
  assert.equal((await p(admin, 'cast', { id: 'c1', cam: true, screen: true })).s, 200); await s1('/live/' + l)
  assert.equal((await p(s1, 'offer', { cast: 'old', oid: 'o1', offer: v })).s, 400); assert.equal((await p(s1, 'offer', { cast: 'c1', oid: 'o1', offer: 'bad' })).s, 400); assert.equal((await p(s1, 'offer', { cast: 'c1', oid: 'o1', offer: v })).s, 200)
  const h = (await admin('/live/' + l)).d; assert.equal(h.rtc.length, 1); assert.equal(h.rtc[0].offer, v); const o = client(); await reg(o, 'student5', { need: 'deaf' }); assert.equal((await o('/live/' + l)).d.rtc, null)
  assert.equal((await p(o, 'answer', { user: h.rtc[0].user_id, oid: 'o1', answer: v })).s, 403); await p(admin, 'answer', { user: h.rtc[0].user_id, oid: 'o1', answer: v })
  const r = (await s1('/live/' + l)).d; assert.equal(r.rtc.answer, v); assert.equal(r.cast.screen, true); assert.deepEqual(r.people, []); assert.ok((await s1(`/live/${l}/ice`)).d[0].urls)
  await p(s1, 'mycam', { cam: true }); assert.equal((await admin('/live/' + l)).d.people.find(x => x.id === h.rtc[0].user_id).cam, 1)
  await p(admin, 'host', { status: 'ended' }); const e = (await s1('/live/' + l)).d; assert.equal(e.cast, null); assert.equal(e.rtc, null)
})

test('رحلة النور وتحدي الدقيقة: مصابيح من المهام، وصندوق مرة واحدة، وأفضل نتيجة', async () => {
  const c = client(); await reg(c, 'student6', { need: 'mute' }); const play = (game, score) => c('/game', 'POST', { game, score })
  assert.equal((await play('x', 5)).s, 400); assert.equal((await play('gap', 151)).s, 400); assert.equal((await play('gap', -1)).s, 400); assert.equal((await t1('/game', 'POST', { game: 'gap', score: 5 })).s, 403); assert.equal((await c('/progress', 'POST', { type: 'game', ref: 'gap' })).s, 400)
  assert.equal((await play('gap', 2)).d.gain, null); const a = (await play('gap', 9)).d; assert.equal(a.record, true); assert.ok(a.gain.gained >= 10); assert.ok(a.gain.tasks.includes('العب تحدي الدقيقة'))
  const b = (await play('gap', 4)).d; assert.equal(b.best, 9); assert.equal(b.record, false); assert.equal(b.gain.gained, 0); assert.equal((await c('/game')).d.gap, 9)
  assert.equal((await c('/chest', 'POST', {})).s, 400); assert.equal((await t1('/chest', 'POST', {})).s, 403)
  const p = (type, ref) => c('/progress', 'POST', { type, ref }).then(r => r.d); let hit = 0; const all = []
  for (const [t, r] of [['read', '1'], ['ayah', '112:1'], ['ayah', '112:2'], ['letter', 'ب'], ['letter', 'ت'], ['voice', 'ر'], ...[1, 2, 3, 4].map(i => ['review', '112:' + i]), ['review', '1:1']]) { const g = await p(t, r); hit += g.chest ? 1 : 0; all.push(...g.tasks) }
  const m = (await c('/achievements')).d.metrics; assert.ok(m.task >= 5, `مهام: ${m.task}`); assert.equal(hit, 1)
  const o = await c('/chest', 'POST', {}); assert.equal(o.s, 200); assert.equal(o.d.gained, 30); assert.equal(o.d.points, m.points + 30); assert.equal((await c('/chest', 'POST', {})).s, 400); assert.equal((await c('/achievements')).d.metrics.chest, 1)
})

test('أحكام التجويد من رسم المصحف', async () => {
  const { tajweed } = await import('../shared/tajweed.ts'), q = (await import('../shared/quran.json', { with: { type: 'json' } })).default, at = (s, n) => tajweed(q.find(x => x.id === s).ayahs[n - 1]).map(h => h.k).join()
  for (const [s, n, r] of [[1, 7, 'izhar,lazim'], [112, 1, 'qalqala'], [113, 2, 'ikhfa,qalqala'], [105, 4, 'ikhfaM,idgham,ikhfa'], [104, 4, 'iqlab,ghunna'], [83, 32, 'munfasil,ghunna,munfasil,muttasil,lazim'], [111, 1, 'munfasil,idgham,qalqala'], [109, 1, 'munfasil']]) assert.equal(at(s, n), r, `${s}:${n}`)
  // كل علامة مد مصنفة، عدا مد البدل
  for (const s of q) for (const a of s.ayahs) assert.equal(tajweed(a).some(h => !h.w), false)
})
test('القاموس العام ومعلومة اليوم', async () => {
  const w = { module: 'dict', title: 'مرحبا', ref: 'التحية', data: '', url: 'https://youtu.be/abcdefghijk', needs: [], published: true }
  assert.equal((await admin('/staff/t/content', 'POST', { ...w, ref: 'غير موجود' })).s, 400); const r = await admin('/staff/t/content', 'POST', w); assert.equal(r.s, 200); assert.ok((await s1('/content/dict')).d.some(x => x.id === r.d.id && x.ref === 'التحية'))
  assert.equal((await admin('/staff/t/content', 'POST', { module: 'fact', title: 'أ', body: '', url: '', needs: [], published: true })).s, 400); assert.ok((await s1('/content/fact')).d.length >= 8)
})
test('الأقسام الفارغة لا تُعلن للطالب', async () => {
  const has = async () => (await s1('/boot')).d.filled.includes('enrich')
  assert.ok((await s1('/boot')).d.filled.includes('noorani')); assert.deepEqual((await anon('/boot')).d.filled, [])
  for (const x of (await admin('/staff/t/content')).d.filter(x => x.module === 'enrich')) await admin('/staff/t/content/' + x.id, 'DELETE')
  assert.equal(await has(), false); const x = { module: 'enrich', title: 'نص', body: 'نص للقراءة', url: '', published: true }
  assert.equal((await admin('/staff/t/content', 'POST', { ...x, needs: ['mute'] })).s, 200); assert.equal(await has(), false)
  assert.equal((await admin('/staff/t/content', 'POST', { ...x, needs: [] })).s, 200); assert.equal(await has(), true)
})
test('كل نوع يرى أقسامه فقط، ولو طلب غيرها مباشرة', async () => {
  const d = client(), m = client(); await reg(d, 'only-deaf', { need: 'deaf' }); await reg(m, 'only-mute', { need: 'mute' })
  const add = async x => assert.equal((await admin('/staff/t/content', 'POST', { title: 'كلمة', body: 'شرح', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', needs: [], published: true, ref: '112', ...x })).s, 200)
  await add({ module: 'sign' }); const types = async c => (await c('/home')).d.tasks.map(t => t.event_type)
  assert.ok((await d('/content/sign')).d.length); assert.deepEqual((await m('/content/sign')).d, []); assert.deepEqual((await m('/content/dict')).d, []); assert.deepEqual((await d('/content/makhraj')).d, [])
  assert.ok((await d('/boot')).d.filled.includes('sign')); assert.ok(!(await m('/boot')).d.filled.includes('sign')); assert.equal((await m('/home')).d.sign, null)
  const td = await types(d), tm = await types(m); assert.ok(td.includes('sign') && !td.includes('voice') && !td.includes('letter')); assert.ok(tm.includes('voice') && tm.includes('letter') && !tm.includes('sign') && !tm.includes('word'))
  const p = (c, type, ref) => c('/progress', 'POST', { type, ref }); assert.equal((await p(d, 'letter', 'ب')).s, 400); assert.equal((await p(m, 'letter', 'ب')).s, 200)
  assert.equal((await d('/voice', 'POST', { letter: 'ب', level: 1 })).s, 403); assert.equal((await d('/voice')).d.length, 0); assert.equal((await m('/voice', 'POST', { letter: 'ب', level: 1 })).s, 200)
  assert.equal((await d('/game', 'POST', { game: 'makhraj', score: 5 })).s, 400); assert.equal((await m('/game', 'POST', { game: 'sign', score: 5 })).s, 400); assert.equal((await m('/game', 'POST', { game: 'gap', score: 5 })).s, 200)
  // تفعيل أداة النوع الآخر يدويًا لا يفتح شيئًا
  await d('/me', 'PATCH', { prefs: { features: { voice: true, articulation: true } } }); assert.equal((await p(d, 'letter', 'ب')).s, 400)
  const f = async c => (await c('/content/fact')).d.map(x => x.title); const fd = await f(d), fm = await f(m); assert.ok(fd.length && fm.length && !fd.some(x => fm.includes(x)))
})
