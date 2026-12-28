import { useEffect, useRef, useState } from 'react'
import { holdMic, refused } from '../capture'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import { EVENT_FEATURE, type Feature, GIFT, GOALS, ITEMS, WEEKLY, goalOf, levelOf } from '../../shared/config'
import { CheerCard, LevelBar } from '../fun'
import { Siraj } from '../siraj'
import { Install } from '../install'
import { Emblem, Rosette } from '../motif'
import { Btn, Check, Chips, Fold, GROUPS, type Content, Empty, SIZES, Field, Head, Icon, Modal, Video, Wait, ZONE, api, count, speak, surahName, useAct, useApp, useLoad, when } from '../core'
import { MyFamily } from './Family'
import { FeatureToggles, NeedPicker } from './Public'
import { SoundBox } from '../sound'
import { HostCast, Viewer } from './Cast'
import { JourneyStrip } from './Play'

const pts = (n: number) => count(n, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة'), days = (n: number) => count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا')
const WHERE: Record<string, string> = { read: '/tilawah', review: '/hifz?m=review', ayah: '/hifz', letter: '/makhraj', voice: '/voice', lesson: '/noorani', sign: '/sign', word: '/dict', recite: '/recite', attend: '/live', game: '/game' }
const TYPE_ZONE = (t: string) => ZONE[WHERE[t]?.slice(1).split('?')[0]] ?? ZONE.tilawah
function Task({ t, own }: { t: any; own?: boolean }) {
  const z = TYPE_ZONE(t.event_type), ok = own ? !!t.done_day : t.done >= t.target, done = Math.min(t.done, t.target)
  return <li><Link className={'quest' + (ok ? ' done' : '')} to={WHERE[t.event_type]}><span className="ico"><Icon n={ok ? 'check' : z.icon} size={26} /></span><span className="grow"><strong>{t.title}</strong>{own && <small>من {t.teacher ?? 'معلمك'}</small>}<span className="pips" role="img" aria-label={ok ? 'أنجزتها' : `${done} من ${t.target}`}>{t.target > 1 && Array.from({ length: Math.min(t.target, 12) }, (_, i) => <i key={i} className={i < Math.round(done / t.target * Math.min(t.target, 12)) ? 'on' : ''} />)}<b>{ok ? 'أنجزتها' : pts(t.points)}</b></span></span><Icon n="next" size={28} /></Link></li>
}
/** أقسام الطالب حسب احتياجه. القسم الذي لم يُضف إليه محتوى لا يظهر حتى لا يفتح صفحة فارغة */
export function useZones() {
  const { has, me, filled } = useApp()
  return GROUPS.flatMap(g => g[1]).filter(k => k === 'sign' || k === 'dict' || k === 'say' ? has('sign') && filled.includes(k === 'sign' ? 'sign' : 'dict') : k === 'voice' ? has('voice') : k === 'makhraj' ? has('articulation') : k === 'game' ? me.modules.includes('hifz') : k === 'journey' || (me.modules.includes(k as any) && (k !== 'enrich' || filled.includes(k))))
}
export function Learn() {
  const z = useZones(), { has } = useApp()
  return <div className="stack learn"><Head title="تعلّم" />{GROUPS.map(([g, all]) => { const l = all.filter(k => z.includes(k)); return l.length > 0 && <section key={g}><h2>{g === 'الحروف والصوت' && !has('voice') ? 'الحروف' : g}</h2><div className="zones" style={{ ['--n' as any]: l.length }}>{l.map(k => <Link key={k} to={'/' + k} className="zone"><Icon n={ZONE[k].icon} size={30} /><strong>{ZONE[k].label}</strong></Link>)}</div></section> })}</div>
}
/** إعلان واحد في كل مرة، ويختفي حين يغلقه الطالب */
function News() {
  const { news } = useApp(), [seen, setSeen] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem('tj-news') ?? '[]') } catch { return [] } }), n = news.find(x => !seen.includes(x.id))
  return n ? <div className="notice"><Icon n="megaphone" /><div className="grow"><strong>{n.title}</strong>{n.body && <p>{n.body}</p>}</div><button type="button" className="hide" aria-label="أخفِ الإعلان" onClick={() => { const s = [...seen, n.id].slice(-50); setSeen(s); localStorage.setItem('tj-news', JSON.stringify(s)) }}><Icon n="x" size={20} /></button></div> : null
}
export function Home() {
  const { user, has } = useApp(), q = useLoad('/home'), d = q.data, act = useAct(), [all, setAll] = useState(false)
  const [s] = (d?.last?.ref ?? '').split(':'), mem = s && d?.last.type !== 'read' && !has('narration'), go = d?.live?.status === 'live' ? [`/live/${d.live.id}`, 'الحلقة بدأت الآن', d.live.title] : d?.replies.length ? ['/recite', d.replies[0].status === 'ok' ? 'معلمك قبل تسميعك' : 'معلمك يطلب إعادة التسميع', `سورة ${surahName(d.replies[0].surah)}`] : d?.sign ? ['/sign', 'شاهد بالإشارة', d.sign.title] : [`${mem ? '/hifz' : '/tilawah'}?s=${s || 1}`, s ? 'أكمل من حيث توقفت' : 'ابدأ من هنا', `سورة ${surahName(s || 1)}`]
  const done = d?.tasks.filter((t: any) => t.done >= t.target).length ?? 0, need = Math.min(GIFT.tasks, d?.tasks.length ?? 0), open = d ? [...d.tasks].sort((a: any, b: any) => +(a.done >= a.target) - +(b.done >= b.target)) : [], gifts = d?.metrics.gift ?? 0, next = ITEMS[Math.min(gifts, ITEMS.length - 1)][0]
  const soon = d?.live && d.live.status !== 'live' && Date.parse(d.live.starts_at.includes('T') ? d.live.starts_at : d.live.starts_at.replace(' ', 'T') + 'Z') - Date.now() < 864e5
  return <div className="stack home"><Wait q={q}>{d && <>
      <section className="hero navy"><Rosette /><div className="htop"><h1>أهلًا {user!.name.split(' ')[0]}</h1>{user!.role === 'student' && <Link className="hbtn" to="/profile" aria-label="حسابي"><Icon n="user" /></Link>}</div><div className="bar" role="img" aria-label={`${d.points} من ${d.goal} نقطة`}><i style={{ width: `${Math.min(100, d.points / d.goal * 100)}%` }} /></div><p>{d.points >= d.goal ? 'أكملت هدف اليوم' : `بقي ${pts(d.goal - d.points)} لهدف اليوم`}{d.metrics.streak > 1 && ` · ${days(d.metrics.streak)} متتالية`}</p></section>
      <Link className="go" to={go[0]}><small>{go[1]}</small><strong>{go[2]}</strong><span className="btn big full">{d.live?.status === 'live' ? 'ادخل الحلقة' : d.replies.length ? 'شاهد الرد' : s ? 'أكمل الآن' : 'ابدأ الآن'}<Icon n="next" /></span></Link>
      {soon && <Link className="tile" to="/live"><Icon n="live" size={28} /><span className="grow"><strong>{d.live.title}</strong><br /><span className="muted">{when(d.live.starts_at)}</span></span><Icon n="next" /></Link>}
      <News />
      {d.cheers.length > 0 && <section className="cheers">{d.cheers.map((c: any) => <CheerCard key={c.id} c={c} />)}<Btn icon="heart" disabled={act.busy} onClick={() => act.run(async () => { await api('/cheers/seen', 'POST', {}); await q.load() })}>شكرًا</Btn></section>}
      {d.tasks.length + d.assigned.length > 0 && <section><div className="row between"><h2>مهام اليوم</h2>{need > 0 && <span className="muted">{Math.min(done, need)} من {need}</span>}</div>{need > 0 && <p className="muted">{done >= need ? 'أخذت وسام اليوم. أحسنت!' : `أنجز ${need} مهام لتأخذ وسام «${next}»`}</p>}
        <ul className="quests">{d.assigned.map((t: any) => <Task key={'a' + t.id} t={t} own />)}{(all ? open : open.slice(0, 3)).map((t: any) => <Task key={t.id} t={t} />)}</ul>{!all && open.length > 3 && <button type="button" className="link" onClick={() => setAll(true)}>كل المهام</button>}</section>}
      <div className="stack tight"><JourneyStrip m={d.metrics} /><Siraj happy={d.points >= d.goal} /></div>
    </>}</Wait></div>
}

/** العبارة بملء الشاشة لمن أمامك، ويمكن قلبها لمن يجلس مقابلك */
function Show({ text, onClose }: { text: string; onClose: () => void }) {
  const r = useRef<HTMLDialogElement>(null), [flip, setFlip] = useState(false), { toast } = useApp(); useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} className="show" aria-label="عبارتك" onCancel={e => { e.preventDefault(); onClose() }}><p className={flip ? 'flip' : ''}>{text}</p><div className="row"><Btn kind="gold big" icon="speaker" onClick={() => { if (!speak(text)) toast('النطق غير متاح في هذا المتصفح.', true) }}>انطقها</Btn><Btn kind="quiet big" icon="flip" aria-pressed={flip} onClick={() => setFlip(!flip)}>اقلبها لمن أمامك</Btn><Btn kind="quiet big" icon="x" onClick={onClose}>أغلق</Btn></div></dialog>
}
export function Aac() {
  const q = useLoad<Content[]>('/content/phrase'), my = useLoad<{ id: number; text: string }[]>('/phrases'), act = useAct(), [show, setShow] = useState(''), [t, setT] = useState(''), [g, setG] = useState(''), [edit, setEdit] = useState(false), { toast } = useApp()
  const groups = [...new Set(q.data?.map(x => x.ref))], cur = groups.includes(g) ? g : groups[0], text = t.trim(), saved = my.data?.some(x => x.text === text), add = (x: string) => setT(v => (v.trim() ? v.trim() + ' ' : '') + x)
  const say = () => { if (!speak(text)) toast('النطق غير متاح في هذا المتصفح.', true) }
  const [build, setBuild] = useState(false), tap = (x: string) => build ? add(x) : setShow(x)
  return <div className="stack"><Head title="لوحة التواصل" help="المس عبارة لتظهر كبيرة أمام من تكلّمه، أو اكتب عبارتك وانطقها." />
    <form className="card stack tight aacform" onSubmit={e => { e.preventDefault(); if (text) setShow(text) }}><div className="row"><label className="grow"><span className="sr">عبارتك</span><input value={t} maxLength={200} onChange={e => setT(e.target.value)} placeholder="اكتب ما تريد قوله" /></label>{t && <Btn kind="quiet" icon="x" onClick={() => setT('')}>امسح</Btn>}</div>
      {text && <div className="row"><Btn type="submit" icon="full">اعرضها</Btn><Btn kind="quiet" icon="speaker" disabled={!text} onClick={say}>انطقها</Btn><Btn kind="quiet" icon="star" disabled={!text || saved || act.busy} onClick={() => act.run(async () => { await api('/phrases', 'POST', { text }); await my.load() }, 'حُفظت في عباراتي')}>{saved ? 'محفوظة' : 'احفظها'}</Btn></div>}{build && <small className="muted">كل عبارة تلمسها تُضاف إلى جملتك.</small>}</form>
    {!!my.data?.length && <section className="stack tight"><div className="row between"><h2>عباراتي</h2><Btn kind={edit ? 'on sm' : 'quiet sm'} icon="edit" aria-pressed={edit} onClick={() => setEdit(!edit)}>{edit ? 'تم' : 'حذف عبارة'}</Btn></div><div className="phrases">{my.data.map(x => <button key={x.id} type="button" className={'phrase mine' + (edit ? ' del' : '')} aria-label={edit ? `احذف: ${x.text}` : x.text} onClick={() => edit ? act.run(async () => { await api('/phrases/' + x.id, 'DELETE'); await my.load() }) : tap(x.text)}>{edit && <Icon n="trash" size={18} />}{x.text}</button>)}</div></section>}
    <Wait q={q}>{groups.length > 0 && <><Chips label="نوع العبارات" list={groups.map(x => [x, x])} value={cur} onChange={setG} />
      <div className="phrases">{q.data!.filter(x => x.ref === cur).map(x => <button key={x.id} type="button" className="phrase" onClick={() => tap(x.title)}>{x.title}</button>)}</div>
      <div><Btn kind={build ? 'on sm' : 'quiet sm'} icon="plus" aria-pressed={build} onClick={() => setBuild(!build)}>ركّب جملة من عدة عبارات</Btn></div></>}</Wait>
    {show && <Show text={show} onClose={() => setShow('')} />}</div>
}

/** شارة لا يستطيع الطالب بلوغها لا تُعرض عليه */
export function Achievements() {
  const q = useLoad('/achievements'), d = q.data, { has } = useApp(), [tab, setTab] = useState('me'), [more, setMore] = useState(false), gifts = d?.metrics.gift ?? 0
  const badges = d?.badges.filter((b: any) => b.earned || !EVENT_FEATURE[b.metric] || has(EVENT_FEATURE[b.metric])).sort((a: any, b: any) => +!!b.earned - +!!a.earned || b.value / b.threshold - a.value / a.threshold)
  return <div className="stack"><Head title="إنجازي" help="كل ما تعلّمته يترك أثرًا هنا." /><Wait q={q}>{d && <>
    <Chips label="أقسام إنجازي" list={[['me', 'تقدّمي'], ['medals', 'أوسمتي'], ...(d.cheers.length + d.evaluations.length ? [['words', 'من معلمي وأهلي']] as [string, string][] : [])]} value={tab} onChange={setTab} />
    {tab === 'me' && <><section className="card stack"><LevelBar points={d.metrics.points} /><div className="stats">{[[d.metrics.points, 'نقطة', 'star'], [d.metrics.streak, 'أيام متتالية', 'flame'], [d.metrics.ayah ?? 0, 'آيات أتقنتها', 'hifz'], [d.metrics.lesson ?? 0, 'دروس أنهيتها', 'noorani']].map(([v, l, i]) => <div className="stat" key={l}><Icon n={i} size={26} /><strong className="num">{v}</strong><span>{l}</span></div>)}</div></section>
      <section className="card stack"><div><h2>تحدي الأسبوع</h2><p className="muted">تعلّم {WEEKLY.days} أيام هذا الأسبوع لتنال {WEEKLY.points} نقطة. ويوم راحة واحد لا يقطع سلسلتك.</p></div><div className="week">{Array.from({ length: 7 }, (_, i) => { const x = new Date(Date.parse(d.start) + i * 864e5), k = x.toISOString().slice(0, 10), on = d.week.includes(k), nm = x.toLocaleDateString('ar', { weekday: 'long', timeZone: 'UTC' }).replace(/^ال/, ''); return <div key={k} className={(on ? 'on' : '') + (k === d.today ? ' now' : '')}><i role="img" aria-label={`${nm}: ${on ? 'تعلّمت' : k > d.today ? 'لم يأتِ بعد' : 'لم تتعلم'}`}>{on && <Icon n="check" size={18} />}</i>{nm}</div> })}</div><strong>{d.week.length >= WEEKLY.days ? 'أتممت التحدي' : `${d.week.length} من ${WEEKLY.days} أيام`}</strong></section></>}
    {tab === 'medals' && <><section className="card stack"><div><h2>أوسمتك</h2><p className="muted">{gifts < ITEMS.length ? `كل يوم تنجز فيه ${GIFT.tasks} مهام تأخذ وسامًا. القادم: ${ITEMS[gifts][0]}.` : 'أخذت كل الأوسمة.'}</p></div><ul className="gallery">{ITEMS.map(([l, a], i) => <li key={a} className={i < gifts ? 'on' : ''}><Emblem icon={a} on={i < gifts} size={30} /><span>{l}</span><span className="sr">{i < gifts ? 'حصلت عليه' : 'لم تحصل عليه بعد'}</span></li>)}</ul></section>
      <section className="stack tight"><h2>الشارات</h2><ul className="badges">{badges.slice(0, more ? 99 : 4).map((b: any) => <li className={'badge' + (b.earned ? ' won' : '')} key={b.id}><span className="disc"><Icon n={b.earned ? 'check' : 'star'} size={34} /></span><strong>{b.title}</strong><small>{b.description}</small>{b.earned ? <small className="chip gold">{when(b.earned)}</small> : <><div className="bar" aria-hidden><i style={{ width: `${Math.min(100, b.value / b.threshold * 100)}%` }} /></div><small className="num">{Math.min(b.value, b.threshold)} من {b.threshold}</small></>}</li>)}</ul>{!more && badges.length > 4 && <button type="button" className="link" onClick={() => setMore(true)}>كل الشارات</button>}</section></>}
    {tab === 'words' && <>{d.cheers.length > 0 && <section className="card stack"><h2>كلمات شجّعتك</h2>{d.cheers.map((c: any) => <CheerCard key={c.id} c={c} />)}</section>}{d.evaluations.length > 0 && <section className="card stack"><h2>تقييم معلمك</h2>{d.evaluations.map((e: any, i: number) => <EvalRow key={i} e={e} />)}</section>}</>}</>}</Wait></div>
}
export const EvalRow = ({ e }: { e: any }) => <div className="task"><div className="stack tight grow"><div className="row">{[['tilawah', 'التلاوة'], ['hifz', 'الحفظ'], ['makhraj', 'المخارج'], ['noorani', 'النورانية']].map(([k, l]) => e[k] && <span className="chip num" key={k}>{l}: {e[k]} من 5</span>)}</div>{e.note && <p>{e.note}</p>}<small className="muted">{when(e.created_at)}{e.teacher && ` · ${e.teacher}`}</small></div></div>

const STATUS: Record<string, string> = { new: 'وصل', review: 'قيد الدراسة', done: 'تم' }
export function Suggestions() {
  const q = useLoad<any[]>('/suggestions'), act = useAct(), [kind, setKind] = useState('فكرة جديدة'), [body, setBody] = useState('')
  return <div className="stack"><Head title="اقتراحاتي" help="اكتب فكرة أو مشكلة، وسيصلك الرد هنا." /><form className="card stack" onSubmit={async e => { e.preventDefault(); if (await act.run(() => api('/suggestions', 'POST', { kind, body }), 'وصل اقتراحك')) { setBody(''); q.load() } }}><Field label="النوع"><select value={kind} onChange={e => setKind(e.target.value)}>{['فكرة جديدة', 'مشكلة واجهتني', 'اقتراح للمحتوى', 'اقتراح للمعلم'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="التفاصيل"><textarea required maxLength={1500} value={body} onChange={e => setBody(e.target.value)} /></Field><Btn type="submit" disabled={act.busy}>أرسل</Btn></form>
    {q.data?.map(s => <article className="card stack tight" key={s.id}><div className="row between"><h3>{s.kind}</h3><span className={'chip ' + (s.status === 'done' ? 'ok' : 'plain')}>{STATUS[s.status]}</span></div><p>{s.body}</p>{s.reply && <p className="notice ok">{s.reply}</p>}</article>)}</div>
}

/** حجم الخط يُحفظ في الجهاز، والألوان الليلية في الحساب */
function Display() {
  const { size, setSize, has, user, reload } = useApp(), act = useAct(), dark = has('highContrast')
  return <section className="card stack"><h2>العرض</h2><div className="stack tight"><h3>حجم الخط</h3><div className="sizes" role="group" aria-label="حجم الخط">{SIZES.map((x, i) => <button key={x} type="button" aria-label={`الحجم ${i + 1}`} aria-pressed={size === x} style={{ fontSize: `${1.1 * x / size}rem` }} onClick={() => setSize(x)}>أبجد</button>)}</div></div>
    <Check label="ألوان ليلية" hint="خلفية سوداء ونص واضح جدًا" checked={dark} onChange={v => act.run(async () => { await api('/me', 'PATCH', { prefs: { features: { ...user!.prefs.features, highContrast: v } } }); await reload() })} /></section>
}
export function Profile() {
  const { user, needs, me, reload, has } = useApp(), u = user!, act = useAct(), [name, setName] = useState(u.name), [grade, setGrade] = useState(u.grade), [code, setCode] = useState(''), [need, setNeed] = useState(u.need), [over, setOver] = useState<Partial<Record<Feature, boolean>>>(u.prefs.features ?? {}), [cur, setCur] = useState(''), [pw, setPw] = useState(''), st = u.role === 'student', n = (st && needs.find(x => x.key === need)) || me
  const save = (e: React.FormEvent) => { e.preventDefault(); act.run(async () => { await api('/me', 'PATCH', { name, grade, need, class_code: code, prefs: { features: over } }); setCode(''); await reload() }, 'حُفظت التغييرات') }, goal = goalOf(u.prefs)
  return <div className="stack"><Head title="حسابي" />{st && <><Display /><Fold title="هدفي اليومي" icon="flame"><div className="goals" role="group" aria-label="الهدف اليومي">{[['هادئ', 'slow'], ['متوسط', 'flame'], ['نشيط', 'rocket']].map(([l, i], k) => <button key={l} type="button" className={goal === GOALS[k] ? 'on' : ''} aria-pressed={goal === GOALS[k]} disabled={act.busy} onClick={() => act.run(async () => { await api('/me', 'PATCH', { prefs: { goal: GOALS[k] } }); await reload() })}><Icon n={i} size={28} /><strong>{l}</strong><small>{GOALS[k]} نقطة</small></button>)}</div></Fold></>}
    <Fold title="بياناتي" icon="user" open={!st}><form className="stack" onSubmit={save}><div className="grid2"><Field label="الاسم"><input required value={name} onChange={e => setName(e.target.value)} /></Field>{st && <><Field label="الصف"><input value={grade} onChange={e => setGrade(e.target.value)} /></Field><Field label="رمز فصل جديد" hint={u.class_id ? 'أنت في فصل الآن. اكتب رمزًا لتنتقل إلى غيره.' : 'يعطيك إياه معلمك'}><input dir="ltr" value={code} onChange={e => setCode(e.target.value)} /></Field></>}</div><Btn type="submit" disabled={act.busy}>احفظ</Btn></form></Fold>
    <Fold title={st ? 'نوعي وأدواتي' : 'الأدوات التي تظهر لك'} icon="sliders"><form className="stack" onSubmit={save}>{st && <NeedPicker value={need} onChange={k => { setNeed(k); setOver({}) }} />}<FeatureToggles n={n} own={st} over={over} onChange={setOver} /><Btn type="submit" disabled={act.busy}>احفظ</Btn></form></Fold>
    {has('clarity') && <SoundBox />}{st && <Fold title="متابعة أهلي" icon="users"><MyFamily /></Fold>}
    <Install /><Fold title="كلمة المرور" icon="key" open={!!u.must_change}><form className="stack" id="password" onSubmit={async e => { e.preventDefault(); if (await act.run(async () => { await api('/me/password', 'POST', { current: cur, password: pw }); await reload() }, 'تغيّرت كلمة المرور')) { setCur(''); setPw('') } }}><div className="grid2"><Field label="الحالية"><input required type="password" dir="ltr" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} /></Field><Field label="الجديدة" hint="8 أحرف على الأقل"><input required minLength={8} type="password" dir="ltr" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field></div><Btn type="submit" disabled={act.busy}>غيّر كلمة المرور</Btn></form></Fold>
    {st && <><Link className="card fold" to="/suggestions"><Icon n="suggestions" />اقتراح أو مشكلة<Icon n="next" size={20} /></Link><Btn kind="quiet full" icon="logout" onClick={async () => { await api('/auth/logout', 'POST', {}).catch(() => {}); await reload() }}>خروج من الحساب</Btn></>}</div>
}

const LIVE: Record<string, [string, string]> = { live: ['مباشرة الآن', 'ok'], scheduled: ['مجدولة', ''], ended: ['انتهت', 'plain'] }
export function LiveList() {
  const q = useLoad<any[]>('/live'), base = useApp().user!.role === 'student' ? '/live/' : '/admin/room/'
  return <div className="stack"><Head title="الحلقات" help="لقاء بالفيديو داخل المنصة، مع سبورة كبيرة ورفع يد بلمسة." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(l => <article className="card stack tight" key={l.id}><div className="row between"><h2>{l.title}</h2><span className={'chip ' + LIVE[l.status][1]}>{LIVE[l.status][0]}</span></div>{l.description && <p>{l.description}</p>}<p className="muted">{when(l.starts_at)} · {l.duration} دقيقة · {l.mode === 'onsite' ? 'حضورية' : 'عن بعد'}{l.teacher && ` · ${l.teacher}`}</p>{l.status !== 'ended' && <Link className={'btn' + (l.status === 'live' ? '' : ' quiet')} to={base + l.id}>{l.status === 'live' ? 'ادخل الحلقة' : 'صفحة الحلقة'}</Link>}</article>)}</div> : <Empty icon="live" title="لا توجد حلقات بعد" text="ستظهر هنا حين يحدد معلمك موعدًا." />}</Wait></div>
}
const REACT: Record<string, [string, string]> = { ok: ['فهمت', 'check'], repeat: ['أعد من فضلك', 'repeat'], slow: ['أبطئ', 'slow'] }
/** نص آلي لكلام المعلم، يُرسل على دفعات */
function Captioner({ send }: { send: (t: string) => Promise<unknown> }) {
  const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition, { toast } = useApp(), [on, setOn] = useState(false), [text, setText] = useState(''), r = useRef<any>(null), live = useRef(false), cb = useRef(send); cb.current = send
  const free = useRef<(() => void) | null>(null), drop = () => { free.current?.(); free.current = null }, buf = useRef({ done: '', now: '', sent: '' }), stop = () => { live.current = false; r.current?.stop(); setOn(false); drop() }
  useEffect(() => () => { live.current = false; r.current?.abort(); drop() }, []) // eslint-disable-line
  useEffect(() => { if (!on) return; const t = setInterval(() => { const b = buf.current, x = (b.done + ' ' + b.now).trim().slice(-300); if (x && x !== b.sent) { b.sent = x; cb.current(x).catch(() => { b.sent = '' }) } }, 2000); return () => clearInterval(t) }, [on])
  if (!SR) return <p className="muted small">الكتابة الآلية لكلامك غير متاحة في هذا المتصفح. جرّب كروم أو سفاري، أو اكتب على السبورة.</p>
  const start = () => {
    const x = new SR(); r.current = x; x.lang = 'ar-SA'; x.continuous = true; x.interimResults = true
    x.onresult = (e: any) => { let now = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const s = e.results[i][0].transcript; if (e.results[i].isFinal) buf.current.done = (buf.current.done + ' ' + s).slice(-600); else now += s } buf.current.now = now; setText((buf.current.done + ' ' + now).trim().slice(-300)) }
    x.onerror = (e: any) => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported', 'network'].includes(e.error)) { live.current = false; setOn(false); drop(); toast(e.error === 'not-allowed' || e.error === 'audio-capture' ? refused({ name: 'NotAllowedError' }, 'الميكروفون') : 'توقفت الكتابة الآلية. حاول مرة أخرى أو اكتب على السبورة.', true) } }
    x.onend = () => { if (live.current && r.current === x) setTimeout(() => live.current && start(), 300) } // يتوقف المتصفح وحده بعد الصمت
    try { free.current ||= holdMic(); x.start(); live.current = true; setOn(true) } catch { drop(); toast('تعذّر تشغيل الكتابة الآلية.', true) }
  }
  return <div className="stack tight"><div className="row"><Btn kind={on ? 'bad' : 'quiet'} icon="captions" onClick={() => { if (on) { stop(); buf.current = { done: '', now: '', sent: '' }; setText(''); cb.current('').catch(() => {}) } else start() }}>{on ? 'أوقف كتابة كلامي' : 'اكتب كلامي للطلاب'}</Btn></div>{on && <p className="caption">{text || 'تكلّم الآن…'}</p>}<small className="muted">يحوّل متصفحك صوتك إلى نص، وقد يرسله إلى شركة المتصفح لذلك. لا تعتمد عليه في نص الآيات.</small></div>
}
/** أسرع عند بدء الاتصال وعند وجود كتابة حيّة، وأهدأ بعد ذلك */
const pace = (d?: any) => !d || d.host || d.caption || (d.cast && !d.rtc?.answer) ? 3000 : 5000
export function Room() {
  const { id } = useParams(), bg = useRef(false), q = useLoad<any>(`/live/${id}`, pace, bg), act = useAct(), d = q.data, [text, setText] = useState(''), [full, setFull] = useState(false), { needs, flash } = useApp(), [msg, setMsg] = useState(''), ph = useLoad<Content[]>('/content/phrase'), seen = useRef<string | null>(null)
  // تنبيه بالضوء حين يتغيّر ما على السبورة أو تبدأ الحلقة
  useEffect(() => { if (!d || d.host) return; const k = d.status + d.board; if (seen.current !== null && seen.current !== k) flash(); seen.current = k }, [d?.status, d?.board]) // eslint-disable-line
  const post = (p: string, b: unknown) => act.run(async () => { await api(`/live/${id}/${p}`, 'POST', b); await q.load() }), hand = !!d?.me?.hand, re = d?.me?.reaction ?? ''
  // «لقاء الآن» يفتح الغرفة ويبدأ مباشرة، مرة واحدة فقط
  const [auto, setAuto] = useState(false), loc = useLocation(), nav = useNavigate(), begin = () => { setAuto(d.mode !== 'onsite'); return post('host', { status: 'live' }) }
  useEffect(() => { if (d?.host && loc.state?.go) { nav('.', { replace: true, state: null }); if (d.status !== 'live') begin() } }, [d?.host]) // eslint-disable-line
  return <div className="stack"><Wait q={q}>{d && <><Head title={d.title} text={`${d.teacher ?? ''} · ${when(d.starts_at)}`}><span className={'chip ' + LIVE[d.status][1]}>{LIVE[d.status][0]}</span></Head>
    {d.host && <div className="row">{d.status !== 'live' ? <Btn kind="big" icon={d.mode === 'onsite' ? 'play' : 'video'} disabled={act.busy} onClick={begin}>{d.mode === 'onsite' ? 'ابدأ الحلقة' : 'ابدأ اللقاء'}</Btn> : <Btn kind="bad" onClick={() => post('host', { status: 'ended' })}>أنهِ الحلقة</Btn>}</div>}
    {d.status === 'live' && (d.host ? <HostCast d={d} bg={bg} auto={auto} /> : <Viewer d={d} />)}
    {d.host && <div className="card stack"><form className="stack tight" onSubmit={e => { e.preventDefault(); post('host', { board: text }) }}><Field label="اكتب على السبورة"><textarea maxLength={1000} value={text} onChange={e => setText(e.target.value)} /></Field><div className="row"><Btn type="submit">اعرض للطلاب</Btn><Btn kind="quiet" onClick={() => { setText(''); post('host', { board: '' }) }}>امسح السبورة</Btn></div></form>{d.status === 'live' && <Captioner send={t => api(`/live/${id}/host`, 'POST', { caption: t })} />}</div>}
    {d.status === 'scheduled' && !d.host ? <Empty icon="clock" title="لم تبدأ الحلقة بعد" text="ابقَ هنا، وستفتح السبورة وحدها حين يبدأ المعلم." /> : d.status === 'ended' && !d.host ? <Empty icon="check" title="انتهت الحلقة"><Link className="btn" to="/">الرئيسية</Link></Empty> : <>
      {(d.board || !d.cast) && <div className="board" aria-live="polite" aria-label="السبورة">{d.board || 'السبورة فارغة'}</div>}
      {!d.host && d.caption && <div className="caption" dir="auto"><small><Icon n="captions" size={18} />نص آلي لكلام المعلم، وقد يخطئ</small>{d.caption}</div>}
      {!d.host && <><form className="card stack tight" onSubmit={async e => { e.preventDefault(); if (msg.trim() && await post('signal', { hand, reaction: re, message: msg.trim() })) setMsg('') }}><h2>اكتب لمعلمك</h2>{d.me?.message && <p className="notice ok" role="status"><Icon n="check" /><span className="grow">أمام معلمك الآن: {d.me.message}</span><Btn kind="quiet sm" onClick={() => post('signal', { hand, reaction: re, message: '' })}>اسحبها</Btn></p>}<div className="row"><label className="grow"><span className="sr">رسالتك</span><input value={msg} maxLength={200} placeholder="اكتب جوابك أو سؤالك" onChange={e => setMsg(e.target.value)} /></label><Btn type="submit" icon="send" disabled={!msg.trim() || act.busy}>أرسل</Btn></div><div className="row">{ph.data?.filter(x => x.ref === 'في الدرس' || x.ref === 'إجابات').map(x => <Btn key={x.id} kind="quiet sm" disabled={act.busy} onClick={() => post('signal', { hand, reaction: re, message: x.title })}>{x.title}</Btn>)}</div></form><div className="row"><Btn kind={hand ? 'big gold' : 'big quiet'} icon="hand" aria-pressed={hand} onClick={() => post('signal', { hand: !hand, reaction: re })}>{hand ? 'يدك مرفوعة' : 'ارفع يدك'}</Btn>{Object.entries(REACT).map(([k, [l, i]]) => <Btn key={k} kind={re === k ? 'on' : 'quiet'} icon={i} aria-pressed={re === k} onClick={() => post('signal', { hand, reaction: re === k ? '' : k })}>{l}</Btn>)}</div><div className="row"><Btn kind="quiet" icon="full" onClick={() => setFull(true)}>كبّر السبورة</Btn></div></>}</>}
    {full && <Modal title="السبورة" onClose={() => setFull(false)}><div className="board">{d.board || 'السبورة فارغة'}</div></Modal>}
    {d.host && <section className="card"><div className="row between"><h2>الحاضرون ({d.people.length})</h2><Btn kind="quiet sm" onClick={() => post('host', { clear: true })}>امسح الإشارات</Btn></div>{d.people.length ? <ul>{d.people.map((p: any) => <li className="task" key={p.id}><span className="grow"><strong>{p.name}</strong> <span className="muted small">{needs.find(n => n.key === p.need)?.label}</span>{p.message && <span className="said">{p.message}</span>}</span>{p.message && <Btn kind="quiet sm" icon="check" onClick={() => post('host', { clear: p.id })}>قرأتها</Btn>}{p.hand ? <Btn kind="gold sm" icon="hand" onClick={() => post('host', { clear: p.id })}>رفع يده</Btn> : null}{p.reaction && <span className="chip"><Icon n={REACT[p.reaction][1]} size={18} />{REACT[p.reaction][0]}</span>}</li>)}</ul> : <p className="muted">لم يدخل أحد بعد.</p>}</section>}
  </>}</Wait></div>
}
