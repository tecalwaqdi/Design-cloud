import { AYAHS, EVENT_FEATURE, type Feature, DAILY, EVENTS, GIFT, LETTERS, WEEKLY, type EventType, goalOf, JOURNEY, journeyOf } from '../shared/config'
import { type C, type User, conf, need, settings, today, weekStart } from './lib'

/** المحتوى الموجّه لاحتياج معيّن، أو للجميع إن كانت القائمة فارغة */
export const forNeed = (col: string) => `(${col}='[]' OR EXISTS (SELECT 1 FROM json_each(${col}) WHERE json_each.value=?))`

/** أدوات نوع الطالب */
export const typeFeatures = async (c: C, u: { need: string }): Promise<Feature[]> => JSON.parse((await conf(c)).needs.find(n => n.key === u.need)?.features ?? '[]')
export const allows = async (c: C, u: User, f?: Feature) => !f || (await typeFeatures(c, u)).includes(f)

function streak(list: { day: string }[]) {
  const days = new Set(list.map(r => r.day))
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

type Q = D1PreparedStatement
/** استعلامات حال الطالب. تُرسل معًا في رحلة واحدة، لأن القاعدة تعالج الرحلات واحدة بعد الأخرى */
const Qs = {
  sums: (c: C, id: number) => c.env.DB.prepare('SELECT type,n,points p FROM event_totals WHERE user_id=? AND n>0').bind(id),
  // يقفز من يوم إلى يوم عبر الفهرس بدل قراءة كل السجل
  days: (c: C, id: number) => c.env.DB.prepare(`WITH RECURSIVE d(day) AS (SELECT MAX(day) FROM events WHERE user_id=?1 UNION ALL SELECT (SELECT MAX(day) FROM events WHERE user_id=?1 AND day<d.day) FROM d WHERE d.day IS NOT NULL LIMIT 400) SELECT day FROM d WHERE day IS NOT NULL`).bind(id),
  badges: (c: C, id: number) => c.env.DB.prepare(`SELECT b.*,(SELECT day FROM events WHERE user_id=?1 AND type='badge' AND ref=CAST(b.id AS TEXT)) earned,
    CASE WHEN b.metric LIKE 'surah:%' THEN (SELECT COUNT(*) FROM events WHERE user_id=?1 AND type='ayah' AND ref>=substr(b.metric,7)||':' AND ref<substr(b.metric,7)||';') END ayat FROM badges b WHERE b.active=1 ORDER BY b.sort,b.id`).bind(id),
  tasks: (c: C, u: { id: number; need: string }) => c.env.DB.prepare(
    `SELECT t.id,t.title,t.event_type,t.target,t.points,(SELECT COUNT(*) FROM events e INDEXED BY events_user_day WHERE e.user_id=?1 AND e.type=t.event_type AND e.day=?2) done
     FROM tasks t WHERE t.active=1 AND ${forNeed('t.needs').replace('?', '?3')}
       AND (t.event_type NOT IN ('sign','word') OR EXISTS (SELECT 1 FROM content WHERE module=CASE t.event_type WHEN 'sign' THEN 'sign' ELSE 'dict' END AND published=1 AND ${forNeed('content.needs').replace('?', '?3')})) ORDER BY t.sort,t.id`).bind(u.id, today(), u.need),
  /** المهام الخاصة: المفتوحة، وما أُنجز اليوم */
  assigned: (c: C, id: number) => c.env.DB.prepare(`SELECT a.id,a.title,a.event_type,a.target,a.points,a.done_day,t.name teacher,(SELECT COUNT(*) FROM events e WHERE e.user_id=a.student_id AND e.type=a.event_type AND e.created_at>=a.created_at) done FROM assigned a LEFT JOIN users t ON t.id=a.teacher_id WHERE a.student_id=? AND (a.done_day IS NULL OR a.done_day=?) ORDER BY a.id`).bind(id, today()),
}
const toMetrics = (sums: any[], days: any[]) => {
  const m: Record<string, number> = { points: 0 }
  for (const r of sums) { m[r.type] = r.n; m.points += r.p }
  m.streak = streak(days); return m
}
const toBadges = (rows: any[], m: Record<string, number>) => rows.map(({ ayat, ...b }) => ({ ...b, value: ayat === null ? m[b.metric] ?? 0 : AYAHS[+b.metric.slice(6)] && ayat >= AYAHS[+b.metric.slice(6)] ? 1 : 0 }))
const mine = (rows: any[], own: Feature[]) => rows.filter(t => !EVENT_FEATURE[t.event_type] || own.includes(EVENT_FEATURE[t.event_type]))

export async function metrics(c: C, id: number) { const [s, d] = await c.env.DB.batch<any>([Qs.sums(c, id), Qs.days(c, id)]); return toMetrics(s.results, d.results) }
/** حال الطالب ومهامه، مع أي استعلامات أخرى تحتاجها الصفحة */
export async function overview(c: C, u: { id: number; need: string }, more: Q[] = []) {
  const own = await typeFeatures(c, u), [s, d, t, a, ...rest] = await c.env.DB.batch<any>([Qs.sums(c, u.id), Qs.days(c, u.id), Qs.tasks(c, u), Qs.assigned(c, u.id), ...more])
  return { metrics: toMetrics(s.results, d.results), tasks: mine(t.results, own), assigned: a.results, rest: rest.map(x => x.results) }
}
export async function badgeList(c: C, id: number, more: Q[] = []) {
  const [s, d, b, ...rest] = await c.env.DB.batch<any>([Qs.sums(c, id), Qs.days(c, id), Qs.badges(c, id), ...more]), m = toMetrics(s.results, d.results)
  return { list: { metrics: m, badges: toBadges(b.results, m) }, rest: rest.map(x => x.results) }
}

export async function record(c: C, u: User, type: EventType, ref: string) {
  need(type in EVENTS && await validRef(c, u, type, ref), 'لا يمكن تسجيل هذا التقدّم.')
  const db = c.env.DB, day = today(), from = weekStart(), pts = Number((await settings(c))['pt_' + type] ?? 0), own = await typeFeatures(c, u)
  const add = (t: string, r: string, key: string, p: number) =>
    db.prepare('INSERT OR IGNORE INTO events (user_id,type,ref,dkey,points,day) VALUES (?,?,?,?,?,?)').bind(u.id, t, r, key, p, day)
  // الرحلة الأولى: سجّل، ثم اقرأ الحال بعد التسجيل
  const [first, s, d, t, a, b, now] = await db.batch<any>([add(type, ref, DAILY.includes(type) ? day : '', pts), Qs.sums(c, u.id), Qs.days(c, u.id), Qs.tasks(c, u), Qs.assigned(c, u.id), Qs.badges(c, u.id),
    db.prepare(`SELECT (SELECT COALESCE(SUM(points),0) FROM events WHERE user_id=?1 AND day=?2) points,(SELECT COUNT(DISTINCT day) FROM events WHERE user_id=?1 AND day>=?3) active,
      (SELECT json_group_array(type||ref) FROM events WHERE user_id=?1 AND day=?2 AND type IN ('task','gift')) got,(SELECT COUNT(*) FROM events WHERE user_id=?1 AND type='week' AND ref=?3) week`).bind(u.id, day, from)])
  const out: Out = { gained: 0, tasks: [], badges: [], points: 0, gift: 0, goal: false, week: false, chest: false }
  if (!first.meta.changes) return out
  out.gained = pts
  const m = toMetrics(s.results, d.results), before = m.task ?? 0, n = now.results[0], got: string[] = JSON.parse(n.got), tasks = mine(t.results, own)
  const plan: { q: Q; p: number; ok: () => void }[] = [], bonus = (t: string, r: string, key: string, p: number, ok: () => void) => { plan.push({ q: add(t, r, key, p), p, ok }); m[t] = (m[t] ?? 0) + 1; m.points += p }
  for (const x of tasks) if (x.done >= x.target && !got.includes('task' + x.id)) bonus('task', String(x.id), day, x.points, () => out.tasks.push(x.title))
  for (const x of a.results) if (!x.done_day && x.done >= x.target) { plan.push({ q: db.prepare('UPDATE assigned SET done_day=? WHERE id=? AND done_day IS NULL').bind(day, x.id), p: 0, ok: () => {} }); bonus('task', 'a' + x.id, '', x.points, () => out.tasks.push(x.title)) }
  if (tasks.length && !got.includes('giftday') && tasks.filter(x => x.done >= x.target).length >= Math.min(GIFT.tasks, tasks.length)) bonus('gift', 'day', day, GIFT.points, () => { out.gift = m.gift })
  if (n.active >= WEEKLY.days && !n.week) bonus('week', from, '', WEEKLY.points, () => { out.week = true })
  for (const x of toBadges(b.results, { ...m })) if (!x.earned && x.value >= x.threshold) bonus('badge', String(x.id), '', x.points, () => out.badges.push(x.title))
  // الرحلة الثانية فقط إن استحق شيئًا. ما سبق منحه من طلب آخر في اللحظة نفسها لا يُحسب مرتين
  if (plan.length) (await db.batch(plan.map(x => x.q))).forEach((r, i) => { if (r.meta.changes) { out.gained += plan[i].p; plan[i].ok() } else m.points -= plan[i].p })
  const steps = before + out.tasks.length, goal = goalOf(JSON.parse(u.prefs)), sum = n.points + out.gained - pts
  out.chest = Math.floor(steps / JOURNEY.step) > Math.floor(before / JOURNEY.step)
  out.points = m.points; out.goal = sum >= goal && sum - out.gained < goal
  return out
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
  const now = await db.prepare(`SELECT (SELECT SUM(points) FROM event_totals WHERE user_id=?1) all_,(SELECT COALESCE(SUM(points),0) FROM events WHERE user_id=?1 AND day=?2) day_,COALESCE((SELECT n FROM event_totals WHERE user_id=?1 AND type='gift'),0) gifts`).bind(u.id, day).first<{ all_: number; day_: number; gifts: number }>(), goal = goalOf(JSON.parse(u.prefs))
  out.points = now!.all_; out.gift = gift ? now!.gifts : 0; out.goal = now!.day_ >= goal && now!.day_ - out.gained < goal
  return out
}
