import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Feature } from '../../shared/config'
import { Btn, type Content, Empty, Field, Head, Icon, Modal, Video, Wait, api, count, speak, surahName, useAct, useApp, useLoad, when } from '../core'
import { MyFamily } from './Family'
import { FeatureToggles, NeedPicker } from './Public'

const pts = (n: number) => count(n, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة'), days = (n: number) => count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا')
const WHERE: Record<string, string> = { read: '/tilawah', review: '/hifz', ayah: '/hifz', letter: '/makhraj', lesson: '/noorani', sign: '/sign', word: '/dict', recite: '/recite', attend: '/live' }
const Star = () => <svg className="star" viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.500"><rect x="8" y="8" width="32" height="32" /><rect x="8" y="8" width="32" height="32" transform="rotate(45 24 24)" /><rect x="14" y="14" width="20" height="20" /><rect x="14" y="14" width="20" height="20" transform="rotate(45 24 24)" /></svg>

export function Home() {
  const { user, news, has, me } = useApp(), q = useLoad('/home'), d = q.data
  const todo = d?.tasks.find((t: any) => t.done < t.target), [s] = (d?.last?.ref ?? '').split(':')
  return <div className="stack"><h1>أهلًا {user!.name.split(' ')[0]}</h1>
    {news.map(n => <div className="notice" key={n.id}><Icon n="megaphone" /><div><strong>{n.title}</strong>{n.body && <p>{n.body}</p>}</div></div>)}
    <Wait q={q}>{d && <>
      {d.live?.status === 'live' && <Link className="tile" to={`/live/${d.live.id}`} style={{ borderColor: 'var(--gold)' }}><span className="ico"><Icon n="live" /></span><span className="grow"><strong>الحلقة بدأت الآن</strong><br />{d.live.title}</span><Icon n="next" /></Link>}
      {d.replies.length > 0 && <Link className="tile" to="/recite" style={{ borderColor: 'var(--gold)' }}><span className="ico"><Icon n="recite" /></span><span className="grow"><strong>رد معلمك على تسميعك</strong><br />سورة {surahName(d.replies[0].surah)}: {d.replies[0].status === 'ok' ? 'مقبول' : 'أعد المحاولة'}</span><Icon n="next" /></Link>}
      <section className="next"><Star />{d.sign ? <><div><h2>درسك بالإشارة</h2><p>{d.sign.title}</p></div><Link className="btn big" to="/sign">شاهد<Icon n="play" /></Link></> :
        <><div><h2>{has('narration') ? `استمع إلى سورة ${surahName(s || 1)}` : s ? `أكمل سورة ${surahName(s)}` : 'ابدأ بسورة الفاتحة'}</h2><p>{todo ? `مهمتك التالية: ${todo.title}` : 'أتممت مهام اليوم. زد إن أحببت.'}</p></div><Link className="btn big" to={`${s && !has('narration') && d.last.type !== 'read' ? '/hifz' : '/tilawah'}?s=${s || 1}`}>{has('narration') ? 'افتح السورة' : s ? 'أكمل' : 'ابدأ'}<Icon n="next" /></Link></>}</section>
      {has('aac') && <Link className="tile" to="/aac"><span className="ico"><Icon n="aac" size={26} /></span><span className="grow"><strong>لوحة التواصل</strong><br /><span className="muted">قل ما تريد بلمسة واحدة</span></span><Icon n="next" /></Link>}
      <div className="grid2"><section className="card"><h2>مهام اليوم</h2>{d.tasks.length ? <ul>{d.tasks.map((t: any) => { const ok = t.done >= t.target; return <li className="task" key={t.id}><span className={'tick num' + (ok ? ' done' : '')} role="img" aria-label={ok ? 'أنجزتها' : `أنجزت ${t.done} من ${t.target}`}>{ok ? <Icon n="check" /> : `${t.done}/${t.target}`}</span><span className="grow"><strong>{t.title}</strong><br /><span className="muted small">{pts(t.points)}</span></span>{!ok && <Link className="btn quiet sm" to={WHERE[t.event_type]} aria-label={`ابدأ: ${t.title}`}>ابدأ</Link>}</li> })}</ul> : <p className="muted">لا مهام اليوم.</p>}</section>
        <section className="card stack"><h2>أسبوعك</h2><div className="week">{Array.from({ length: 7 }, (_, i) => { const x = new Date(Date.parse(d.today) - (6 - i) * 864e5), k = x.toISOString().slice(0, 10), on = d.week.some((w: any) => w.day === k), nm = x.toLocaleDateString('ar', { weekday: 'long', timeZone: 'UTC' }).replace(/^ال/, ''); return <div key={k} className={(on ? 'on' : '') + (i === 6 ? ' now' : '')}><i role="img" aria-label={`${nm}: ${on ? 'تعلّمت' : 'لم تتعلم'}`}>{on && <Icon n="check" size={18} />}</i>{nm}</div> })}</div>
          <div className="row"><span className="chip gold"><Icon n="flame" size={18} />{d.metrics.streak ? `${days(d.metrics.streak)} متتالية` : 'ابدأ سلسلتك اليوم'}</span><span className="chip"><Icon n="star" size={18} />{pts(d.metrics.points)}</span></div>
          {d.live && d.live.status !== 'live' && <Link className="tile" to="/live"><span className="ico"><Icon n="live" /></span><span className="grow"><strong>{d.live.title}</strong><br /><span className="muted small">{when(d.live.starts_at)}</span></span></Link>}</section></div>
      <p className="muted small">واجهتك الآن مهيأة لـ«{me.label}». <Link to="/profile">غيّرها من حسابي</Link></p>
    </>}</Wait></div>
}

export function Aac() {
  const q = useLoad<Content[]>('/content/phrase'), [show, setShow] = useState(''), [t, setT] = useState(''), { toast } = useApp()
  const say = (x: string) => { if (!speak(x)) toast('النطق غير متاح في هذا المتصفح.', true) }, groups = [...new Set(q.data?.map(x => x.ref))]
  useEffect(() => { if (!show) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setShow(''); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [show])
  return <div className="stack"><Head title="لوحة التواصل" text="المس عبارة لتظهر كبيرة أمام من تكلّمه، أو اكتب عبارتك وانطقها." />
    <form className="card row aacform" onSubmit={e => { e.preventDefault(); if (t.trim()) setShow(t.trim()) }}><label className="grow"><span className="sr">عبارتك</span><input value={t} maxLength={200} onChange={e => setT(e.target.value)} placeholder="اكتب ما تريد قوله" /></label><Btn type="submit" icon="full" disabled={!t.trim()}>اعرضها</Btn><Btn kind="quiet" icon="speaker" disabled={!t.trim()} onClick={() => say(t)}>انطقها</Btn></form>
    <Wait q={q}>{groups.map(g => <section key={g} className="stack tight"><h2>{g}</h2><div className="phrases">{q.data!.filter(x => x.ref === g).map(x => <button key={x.id} type="button" className="phrase" onClick={() => { setT(x.title); setShow(x.title) }}>{x.title}</button>)}</div></section>)}</Wait>
    {show && <button type="button" autoFocus className="show" onClick={() => setShow('')} aria-label={`${show}. المس للإغلاق`}>{show}</button>}</div>
}

export function Achievements() {
  const q = useLoad('/achievements'), d = q.data
  return <div className="stack"><Head title="إنجازي" /><Wait q={q}>{d && <><div className="stats">{[[d.metrics.points, 'مجموع النقاط'], [d.metrics.streak, 'أيام متتالية'], [d.metrics.ayah ?? 0, 'آيات أتقنتها'], [d.metrics.lesson ?? 0, 'دروس أنهيتها']].map(([v, l]) => <div className="card stat" key={l}><strong className="num">{v}</strong>{l}</div>)}</div>
    <section className="stack tight"><h2>الشارات</h2><ul className="grid3">{d.badges.map((b: any) => <li className="card stack tight" key={b.id}><div className="row"><span className="ico" style={b.earned ? { background: 'var(--gold)', color: '#241600' } : {}}><Icon n="achievements" /></span><div className="grow"><h3>{b.title}</h3><p className="muted small">{b.description}</p></div></div>{b.earned ? <span className="chip gold">نلتها في {when(b.earned)}</span> : <><div className="bar" aria-hidden><i style={{ width: `${Math.min(100, b.value / b.threshold * 100)}%` }} /></div><small className="num">{Math.min(b.value, b.threshold)} من {b.threshold}</small></>}</li>)}</ul></section>
    {d.evaluations.length > 0 && <section className="card stack"><h2>تقييم معلمك</h2>{d.evaluations.map((e: any, i: number) => <EvalRow key={i} e={e} />)}</section>}</>}</Wait></div>
}
export const EvalRow = ({ e }: { e: any }) => <div className="task"><div className="stack tight grow"><div className="row">{[['tilawah', 'التلاوة'], ['hifz', 'الحفظ'], ['makhraj', 'المخارج'], ['noorani', 'النورانية']].map(([k, l]) => e[k] && <span className="chip num" key={k}>{l}: {e[k]} من 5</span>)}</div>{e.note && <p>{e.note}</p>}<small className="muted">{when(e.created_at)}{e.teacher && ` · ${e.teacher}`}</small></div></div>

const STATUS: Record<string, string> = { new: 'وصل', review: 'قيد الدراسة', done: 'تم' }
export function Suggestions() {
  const q = useLoad<any[]>('/suggestions'), act = useAct(), [kind, setKind] = useState('فكرة جديدة'), [body, setBody] = useState('')
  return <div className="stack"><Head title="اقتراحاتي" text="اكتب فكرة أو مشكلة، وسيصلك الرد هنا." /><form className="card stack" onSubmit={async e => { e.preventDefault(); if (await act.run(() => api('/suggestions', 'POST', { kind, body }), 'وصل اقتراحك')) { setBody(''); q.load() } }}><Field label="النوع"><select value={kind} onChange={e => setKind(e.target.value)}>{['فكرة جديدة', 'مشكلة واجهتني', 'اقتراح للمحتوى', 'اقتراح للمعلم'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="التفاصيل"><textarea required maxLength={1500} value={body} onChange={e => setBody(e.target.value)} /></Field><Btn type="submit" disabled={act.busy}>أرسل</Btn></form>
    {q.data?.map(s => <article className="card stack tight" key={s.id}><div className="row between"><h3>{s.kind}</h3><span className={'chip ' + (s.status === 'done' ? 'ok' : 'plain')}>{STATUS[s.status]}</span></div><p>{s.body}</p>{s.reply && <p className="notice ok">{s.reply}</p>}</article>)}</div>
}

export function Profile() {
  const { user, needs, reload } = useApp(), u = user!, act = useAct(), [name, setName] = useState(u.name), [grade, setGrade] = useState(u.grade), [code, setCode] = useState(''), [need, setNeed] = useState(u.need), [over, setOver] = useState<Partial<Record<Feature, boolean>>>(u.prefs.features ?? {}), [cur, setCur] = useState(''), [pw, setPw] = useState(''), n = needs.find(x => x.key === need) ?? needs[0], st = u.role === 'student'
  return <div className="stack"><Head title="حسابي" /><form className="card stack" onSubmit={e => { e.preventDefault(); act.run(async () => { await api('/me', 'PATCH', { name, grade, need, class_code: code, prefs: { features: over } }); setCode(''); await reload() }, 'حُفظت التغييرات') }}>
    {st && <><h2>احتياجك</h2><NeedPicker value={need} onChange={k => { setNeed(k); setOver({}) }} /></>}<h2>ما يظهر لك</h2><FeatureToggles n={n} over={over} onChange={setOver} />
    <div className="grid2"><Field label="الاسم"><input required value={name} onChange={e => setName(e.target.value)} /></Field>{st && <><Field label="الصف"><input value={grade} onChange={e => setGrade(e.target.value)} /></Field><Field label="رمز فصل جديد" hint={u.class_id ? 'أنت في فصل الآن. اكتب رمزًا لتنتقل إلى غيره.' : 'يعطيك إياه معلمك'}><input dir="ltr" value={code} onChange={e => setCode(e.target.value)} /></Field></>}</div><Btn type="submit" disabled={act.busy}>احفظ التغييرات</Btn></form>{st && <MyFamily />}
    <form className="card stack" id="password" onSubmit={async e => { e.preventDefault(); if (await act.run(async () => { await api('/me/password', 'POST', { current: cur, password: pw }); await reload() }, 'تغيّرت كلمة المرور')) { setCur(''); setPw('') } }}><h2>كلمة المرور</h2><div className="grid2"><Field label="الحالية"><input required type="password" dir="ltr" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} /></Field><Field label="الجديدة" hint="8 أحرف على الأقل"><input required minLength={8} type="password" dir="ltr" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field></div><Btn type="submit" kind="quiet" disabled={act.busy}>غيّر كلمة المرور</Btn></form></div>
}

const LIVE: Record<string, [string, string]> = { live: ['مباشرة الآن', 'ok'], scheduled: ['مجدولة', ''], ended: ['انتهت', 'plain'] }
export function LiveList() {
  const q = useLoad<any[]>('/live'), base = useApp().user!.role === 'student' ? '/live/' : '/admin/room/'
  return <div className="stack"><Head title="الحلقات" text="سبورة نصية كبيرة، ورفع يد بلمسة، دون حاجة إلى الصوت." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(l => <article className="card stack tight" key={l.id}><div className="row between"><h2>{l.title}</h2><span className={'chip ' + LIVE[l.status][1]}>{LIVE[l.status][0]}</span></div>{l.description && <p>{l.description}</p>}<p className="muted">{when(l.starts_at)} · {l.duration} دقيقة · {l.mode === 'onsite' ? 'حضورية' : 'عن بعد'}{l.teacher && ` · ${l.teacher}`}</p>{l.status !== 'ended' && <Link className={'btn' + (l.status === 'live' ? '' : ' quiet')} to={base + l.id}>{l.status === 'live' ? 'ادخل الحلقة' : 'صفحة الحلقة'}</Link>}</article>)}</div> : <Empty icon="live" title="لا توجد حلقات بعد" text="ستظهر هنا حين يحدد معلمك موعدًا." />}</Wait></div>
}
const REACT: Record<string, [string, string]> = { ok: ['فهمت', 'check'], repeat: ['أعد من فضلك', 'repeat'], slow: ['أبطئ', 'slow'] }
export function Room() {
  const { id } = useParams(), q = useLoad(`/live/${id}`, 3000), act = useAct(), d = q.data, [text, setText] = useState(''), [full, setFull] = useState(false), needs = useApp().needs
  const post = (p: string, b: unknown) => act.run(async () => { await api(`/live/${id}/${p}`, 'POST', b); await q.load() }), hand = !!d?.me?.hand, re = d?.me?.reaction ?? ''
  return <div className="stack"><Wait q={q}>{d && <><Head title={d.title} text={`${d.teacher ?? ''} · ${when(d.starts_at)}`}><span className={'chip ' + LIVE[d.status][1]}>{LIVE[d.status][0]}</span></Head>
    {d.host && <div className="card stack"><div className="row">{d.status !== 'live' ? <Btn icon="play" onClick={() => post('host', { status: 'live' })}>ابدأ الحلقة</Btn> : <Btn kind="bad" onClick={() => post('host', { status: 'ended' })}>أنهِ الحلقة</Btn>}{d.url && <a className="btn quiet" href={d.url} target="_blank" rel="noreferrer"><Icon n="external" />رابط اللقاء</a>}</div>
      <form className="stack tight" onSubmit={e => { e.preventDefault(); post('host', { board: text }) }}><Field label="اكتب على السبورة"><textarea maxLength={1000} value={text} onChange={e => setText(e.target.value)} /></Field><div className="row"><Btn type="submit">اعرض للطلاب</Btn><Btn kind="quiet" onClick={() => { setText(''); post('host', { board: '' }) }}>امسح السبورة</Btn></div></form></div>}
    {d.status === 'scheduled' && !d.host ? <Empty icon="clock" title="لم تبدأ الحلقة بعد" text="ابقَ هنا، وستفتح السبورة وحدها حين يبدأ المعلم." /> : d.status === 'ended' && !d.host ? <Empty icon="check" title="انتهت الحلقة"><Link className="btn" to="/">الرئيسية</Link></Empty> : <>
      <div className="board" aria-live="polite" aria-label="السبورة">{d.board || 'السبورة فارغة'}</div>
      {!d.host && <><div className="row"><Btn kind={hand ? 'big gold' : 'big quiet'} icon="hand" aria-pressed={hand} onClick={() => post('signal', { hand: !hand, reaction: re })}>{hand ? 'يدك مرفوعة' : 'ارفع يدك'}</Btn>{Object.entries(REACT).map(([k, [l, i]]) => <Btn key={k} kind={re === k ? 'on' : 'quiet'} icon={i} aria-pressed={re === k} onClick={() => post('signal', { hand, reaction: re === k ? '' : k })}>{l}</Btn>)}</div><div className="row">{d.url && <a className="btn quiet" href={d.url} target="_blank" rel="noreferrer"><Icon n="external" />افتح لقاء الفيديو</a>}<Btn kind="quiet" icon="full" onClick={() => setFull(true)}>كبّر السبورة</Btn></div></>}</>}
    {full && <Modal title="السبورة" onClose={() => setFull(false)}><div className="board">{d.board || 'السبورة فارغة'}</div></Modal>}
    {d.host && <section className="card"><div className="row between"><h2>الحاضرون ({d.people.length})</h2><Btn kind="quiet sm" onClick={() => post('host', { clear: true })}>امسح الإشارات</Btn></div>{d.people.length ? <ul>{d.people.map((p: any) => <li className="task" key={p.id}><span className="grow"><strong>{p.name}</strong> <span className="muted small">{needs.find(n => n.key === p.need)?.label}</span></span>{p.hand ? <Btn kind="gold sm" icon="hand" onClick={() => post('host', { clear: p.id })}>رفع يده</Btn> : null}{p.reaction && <span className="chip"><Icon n={REACT[p.reaction][1]} size={18} />{REACT[p.reaction][0]}</span>}</li>)}</ul> : <p className="muted">لم يدخل أحد بعد.</p>}</section>}
  </>}</Wait></div>
}
