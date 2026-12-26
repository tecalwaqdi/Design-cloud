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
  assert.equal((await reg(anon, 'n', { consent: false })).s, 400); assert.equal((await reg(anon, 'n', { need: 'zzz' })).s, 400)
  assert.equal((await reg(s1, 'student1', { role: 'admin' })).d.status, 'active')
  assert.equal((await s1('/boot')).d.user.role, 'student', 'لا يمنح نفسه دور المدير')
  await reg(s2, 'student2', { need: 'blind' }); assert.equal((await reg(t1, 'teacher1', { role: 'teacher' })).d.status, 'pending'); await reg(t2, 'teacher2', { role: 'teacher' })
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
  const l = { title: 'حلقة', class_id: k1, starts_at: new Date().toISOString(), duration: 30, url: 'https://meet.example.test/a' }
  assert.equal((await t2('/staff/t/live', 'POST', l)).s, 400); const i = (await t1('/staff/t/live', 'POST', l)).d.id
  assert.equal((await s1('/live/' + i)).d.url, ''); assert.equal((await s2('/live/' + i)).s, 404); assert.equal((await s1(`/live/${i}/host`, 'POST', { status: 'live' })).s, 403)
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
  assert.equal((await s1('/staff/media', 'POST', up)).s, 403); assert.equal((await t1('/staff/media', 'POST', { ...up, type: 'text/html' })).s, 400); assert.equal((await t1('/staff/media', 'POST', { ...up, size: 1e9 })).s, 400)
  const m = (await t1('/staff/media', 'POST', up)).d.id, part = (c, n, b) => c.raw(`/staff/media/${m}/${n}`, { method: 'PUT', body: b })
  assert.equal((await part(t2, 1, data.slice(0, 8388608))).status, 404); assert.equal((await part(t1, 1, data.slice(0, 100))).status, 400)
  const parts = [await (await part(t1, 1, data.slice(0, 8388608))).json(), await (await part(t1, 2, data.slice(8388608))).json()]
  assert.equal((await t1('/staff/t/content', 'POST', { module: 'enrich', title: 'x', url: `/api/media/${m}.mp4` })).s, 400, 'غير مكتمل')
  const { url } = (await t1(`/staff/media/${m}/done`, 'POST', { parts })).d, path = url.replace('/api', '')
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
  const l = (await admin('/staff/t/content')).d.find(x => x.title === 'الحركات الثلاث'), size = 50, m = (await admin('/staff/media', 'POST', { name: 'v', type: 'audio/webm', size })).d.id
  const p = await (await admin.raw(`/staff/media/${m}/1`, { method: 'PUT', body: new Uint8Array(size) })).json(), { url } = (await admin(`/staff/media/${m}/done`, 'POST', { parts: [p] })).d
  assert.equal((await admin('/staff/cells/' + l.id, 'PUT', { cell: 'x', url })).s, 400); assert.equal((await t1('/staff/cells/' + l.id)).s, 404); assert.equal((await admin('/staff/cells/' + l.id, 'PUT', { cell: 'بَ', url })).s, 200)
  assert.equal(JSON.parse((await s1('/content/noorani')).d.find(x => x.id === l.id).clips)['بَ'], url)
})
test('حد محاولات الدخول', async () => { let r; for (let i = 0; i < 11; i++) r = await anon('/auth/login', 'POST', { email: mail('none'), password: 'x' }); assert.equal(r.s, 429) })
