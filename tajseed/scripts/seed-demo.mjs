// بيانات تجريبية للقاعدة المحلية فقط. لا تُشغَّل على المنصة المنشورة.
import { execFileSync } from 'node:child_process'
import { BASE, client } from './client.mjs'
if (!/localhost|127\.0\.0\.1/.test(BASE)) throw new Error('للتجربة المحلية فقط')
const pw = 'password-123', a = client(), setup = await a('/auth/setup', 'POST', { key: process.env.SETUP_KEY ?? 'local-setup-key', name: 'مدير المنصة', email: 'admin@example.test', password: pw })
if (setup.s !== 200) { const l = await a('/auth/login', 'POST', { email: 'admin@example.test', password: pw }); if (l.s !== 200) throw new Error(l.d.error) }
await client()('/auth/register', 'POST', { role: 'teacher', name: 'معلم تجريبي', email: 'teacher@example.test', password: pw, consent: true })
const t = (await a('/staff/users')).d.find(u => u.email === 'teacher@example.test'); await a('/staff/users/' + t.id, 'PUT', { ...t, status: 'active' })
await a('/staff/t/classes', 'POST', { name: 'فصل تجريبي', code: 'demo', teacher_id: t.id })
const keys = ['deafmute', 'lowsense', 'deafmute2', 'lowsense2']
for (const k of keys) await client()('/auth/register', 'POST', { name: `طالب تجريبي ${keys.indexOf(k) + 1}`, email: `${k}@example.test`, password: pw, need: k.replace('2', ''), class_code: 'demo', consent: true })
const sc = client(); await sc('/auth/login', 'POST', { email: 'deafmute@example.test', password: pw }); const { code } = (await sc('/me/guardians/code', 'POST', {})).d
const pc = client(); await pc('/auth/register', 'POST', { role: 'parent', name: 'ولي أمر تجريبي', email: 'parent@example.test', password: pw, consent: true }); await pc('/parent/link', 'POST', { code })
const tm = client(); await tm('/auth/login', 'POST', { email: 'teacher@example.test', password: pw })
const k = (await tm('/staff/myclasses')).d[0]; await tm('/staff/t/live', 'POST', { title: 'مراجعة سورة الإخلاص', class_id: k.id, starts_at: new Date(Date.now() + 864e5).toISOString(), duration: 30 })
// نشاط سابق متفاوت حتى تظهر التقارير
const ids = (await a('/staff/users')).d.filter(u => u.role === 'student' && u.class_id === k.id).map(u => u.id), sql = []
ids.forEach((id, n) => { for (let d = 1; d < 30; d++) if ((d * 7 + n * 5) % (n + 2) < 2 && n < 6) { const day = `date('now','+3 hours','-${d} days')`, s = 114 - (d % 10); sql.push(`INSERT OR IGNORE INTO events (user_id,type,ref,dkey,points,day) VALUES (${id},'review','${s}:1',${day},2,${day}),(${id},'read','${s}',${day},10,${day}),(${id},'ayah','${s}:${1 + d % 3}','',10,${day});`) } })
execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql.join('')], { stdio: 'ignore' })
console.log(`تم. الحسابات: admin@ teacher@ parent@ ${keys.map(k => k + '@').join(' ')} example.test — كلمة المرور ${pw}`)
