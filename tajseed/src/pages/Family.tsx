import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { type EventType } from '../../shared/config'
import { Btn, Empty, Field, Head, Icon, Modal, Wait, api, count, surahName, useAct, useApp, useLoad, when } from '../core'
import { CheerForm } from '../fun'
import { EvalRow } from './Me'
import { type Rec, RecCard } from './Recite'

type Week = { types: Partial<Record<EventType, number>>; days: string[]; points: number }
const dayN = (n: number) => count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا')
const ROWS: [EventType, string][] = [['ayah', 'آيات أتقنها'], ['review', 'آيات راجعها'], ['read', 'سور قرأها'], ['recite', 'تسميعات قُبلت'], ['lesson', 'دروس نورانية'], ['letter', 'مخارج حروف'], ['sign', 'مقاطع إشارة'], ['word', 'كلمات بالإشارة'], ['attend', 'حلقات حضرها'], ['game', 'ألعاب لعبها']]
const Link_ = ({ onDone }: { onDone: (id: number) => void }) => { const act = useAct(), [code, setCode] = useState(''); return <form className="stack" onSubmit={e => { e.preventDefault(); act.run(async () => onDone((await api('/parent/link', 'POST', { code })).id), 'رُبط الحساب') }}><Field label="رمز المتابعة" hint="من حساب الطالب: حسابي، ثم «متابعة أهلي»، ثم «أنشئ رمزًا»."><input required dir="ltr" maxLength={20} autoComplete="off" value={code} onChange={e => setCode(e.target.value)} /></Field><Btn type="submit" disabled={act.busy}>اربط الحساب</Btn></form> }
/** نصيحة واحدة من بيانات الأسبوع نفسها */
const tip = (w: Week, recs: Rec[] | undefined) => !w.days.length ? 'لم يتعلم هذا الأسبوع. ابدأ معه بسورة قصيرة، ولو خمس دقائق.' : recs?.some(r => r.status === 'again') ? 'طلب معلمه إعادة تسميع. شاهد الرد معه وساعده على المحاولة مرة أخرى.' : !w.types.review ? 'لم يراجع ما حفظه هذا الأسبوع. مراجعة آيات قليلة كل يوم تثبّت الحفظ.' : w.days.length < 3 ? 'تعلّم في أيام قليلة. وقت ثابت كل يوم أنفع من جلسة طويلة.' : 'أسبوع جيد. أخبره أنك رأيت إنجازه.'

export function Children() {
  const { user } = useApp(), q = useLoad<any[]>('/parent/children'), nav = useNavigate(), [add, setAdd] = useState(false)
  return <div className="stack"><Head title={`أهلًا ${user!.name.split(' ')[0]}`} text="تابع تعلّم أبنائك هذا الأسبوع.">{!!q.data?.length && <Btn icon="plus" onClick={() => setAdd(true)}>أضف ابنًا أو ابنة</Btn>}</Head>
    <Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(s => <Link className="card stack childcard" key={s.id} to={`/child/${s.id}`}><div className="row between"><h2>{s.name}</h2><Icon n="next" /></div>{(s.class_name || s.grade) && <p className="muted">{[s.class_name, s.grade].filter(Boolean).join(' · ')}</p>}<Dots start={weekOf(s.today)} today={s.today} days={s.week.days} /><p>{s.week.days.length ? `تعلّم في ${dayN(s.week.days.length)} هذا الأسبوع` : 'لم يبدأ هذا الأسبوع بعد'}</p></Link>)}</div> : <section className="card stack auth slim"><h2>اربط حساب ابنك أو ابنتك</h2><Link_ onDone={id => nav(`/child/${id}`)} /></section>}</Wait>
    {add && <Modal title="ربط حساب طالب" onClose={() => setAdd(false)}><Link_ onDone={id => nav(`/child/${id}`)} /></Modal>}</div>
}
const shift = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), weekOf = (d: string) => shift(d, -new Date(d).getUTCDay())
function Dots({ start, today, days }: { start: string; today: string; days: string[] }) {
  return <div className="week">{Array.from({ length: 7 }, (_, i) => { const k = shift(start, i), on = days.includes(k), nm = new Date(k).toLocaleDateString('ar', { weekday: 'long', timeZone: 'UTC' }).replace(/^ال/, ''); return <div key={k} className={(on ? 'on' : '') + (k === today ? ' now' : '')}><i role="img" aria-label={`${nm}: ${k > today ? 'لم يأتِ بعد' : on ? 'تعلّم' : 'لم يتعلم'}`}>{on && <Icon n="check" size={18} />}</i>{nm}</div> })}</div>
}

export function Child() {
  const { id } = useParams(), { toast, settings } = useApp(), nav = useNavigate(), act = useAct(), [back, setBack] = useState(0), [un, setUn] = useState(false), q = useLoad(`/parent/children/${id}?back=${back}`), recs = useLoad<Rec[]>(`/recite?student=${id}`), d = q.data
  const rows = d ? ROWS.filter(([k]) => d.cur.types[k] || d.prev.types[k]) : [], by: [string, number][] = !d ? [] : Object.entries((d.ayahs as string[]).reduce((m: Record<string, number>, r) => { const s = r.split(':')[0]; m[s] = (m[s] ?? 0) + 1; return m }, {}))
  const share = async () => {
    const t = [`${settings.name}: أسبوع ${d.student.name}`, `من ${when(d.start)} إلى ${when(d.end)}`, `أيام التعلّم: ${d.cur.days.length} من 7`, ...rows.filter(([k]) => d.cur.types[k]).map(([k, l]) => `${l}: ${d.cur.types[k]}`), ...(by.length ? [`الحفظ: ${by.map(([s, n]) => `${surahName(s)} (${n})`).join('، ')}`] : [])].join('\n')
    try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('نُسخ الملخص. الصقه حيث تريد.') } } catch (e: any) { if (e.name !== 'AbortError') toast('تعذّرت المشاركة.', true) }
  }
  return <div className="stack"><Wait q={q}>{d && <><Head title={d.student.name} text={[d.student.class_name, d.student.grade].filter(Boolean).join(' · ')}><div className="row noprint"><Btn kind="quiet" icon="share" onClick={share}>شارك الملخص</Btn><Btn kind="quiet" icon="print" onClick={() => print()}>اطبع</Btn></div></Head>
    <section className="card stack"><div className="row between"><div><h2>{back === 0 ? 'هذا الأسبوع' : back === 1 ? 'الأسبوع الماضي' : 'ملخص الأسبوع'}</h2><small className="muted">من {when(d.start)} إلى {when(d.end)}</small></div><div className="row noprint"><Btn kind="quiet sm" disabled={back >= 12} onClick={() => setBack(back + 1)}><Icon n="back" size={18} />الأسبوع السابق</Btn><Btn kind="quiet sm" disabled={!back} onClick={() => setBack(back - 1)}>التالي<Icon n="next" size={18} /></Btn></div></div>
      <Dots start={d.start} today={d.today} days={d.cur.days} />
      {rows.length ? <table className="wk"><thead><tr><th>ماذا تعلّم؟</th><th>هذا الأسبوع</th><th>الذي قبله</th></tr></thead><tbody>{rows.map(([k, l]) => <tr key={k}><td>{l}</td><td className="num"><strong>{d.cur.types[k] ?? 0}</strong></td><td className="num muted">{d.prev.types[k] ?? 0}</td></tr>)}</tbody></table> : <p className="muted">لا نشاط في هذا الأسبوع ولا الذي قبله.</p>}
      {by.length > 0 && <p><strong>حفظ من: </strong>{by.map(([s, n]) => `${surahName(s)} (${count(n, 'آية', 'آيتان', 'آيات', 'آية')})`).join('، ')}</p>}{d.badges.length > 0 && <p className="row">{d.badges.map((b: any) => <span className="chip gold" key={b.title}><Icon n="achievements" size={18} />{b.title}</span>)}</p>}
      {back === 0 && <p className="notice"><Icon n="suggestions" />{tip(d.cur, recs.data)}</p>}</section>
    <CheerForm path={`/parent/children/${id}/cheers`} name={d.student.name.split(' ')[0]} />
    <div className="grid2"><section className="card"><h2>مهام اليوم</h2>{d.tasks.length ? <ul>{d.tasks.map((t: any) => <li className="task" key={t.id}><span className={'tick num' + (t.done >= t.target ? ' done' : '')} role="img" aria-label={t.done >= t.target ? 'أنجزها' : `أنجز ${t.done} من ${t.target}`}>{t.done >= t.target ? <Icon n="check" /> : `${t.done}/${t.target}`}</span><span className="grow">{t.title}</span></li>)}</ul> : <p className="muted">لا مهام اليوم.</p>}</section>
      <section className="card stack"><h2>الحلقات القادمة</h2>{d.live.length ? d.live.map((l: any) => <div key={l.starts_at}><strong>{l.title}</strong><p className="muted">{when(l.starts_at)}</p></div>) : <p className="muted">لا حلقات محددة الآن.</p>}<h2>منذ البداية</h2><p className="row"><span className="chip">{count(d.metrics.ayah ?? 0, 'آية متقنة', 'آيتان متقنتان', 'آيات متقنة', 'آية متقنة')}</span><span className="chip gold"><Icon n="flame" size={18} />{d.metrics.streak ? `${dayN(d.metrics.streak)} متتالية` : 'لا سلسلة الآن'}</span></p></section></div>
    <section className="card"><h2>تقييم المعلم</h2>{d.evaluations.length ? d.evaluations.map((e: any) => <EvalRow key={e.id} e={e} />) : <p className="muted">لا تقييم بعد.</p>}</section>
    {!!recs.data?.length && <section className="stack noprint"><h2>التسميع وردود المعلم</h2><div className="grid2">{recs.data.map(r => <RecCard key={r.id} r={{ ...r, seen: 1 }} />)}</div></section>}
    <div className="noprint"><button type="button" className="link" onClick={() => setUn(true)}>ألغِ متابعة {d.student.name}</button></div>
    {un && <Modal title="إلغاء المتابعة" onClose={() => setUn(false)}><p>لن ترى تقدّم {d.student.name}. يبقى حساب الطالب كما هو، ويمكنك ربطه من جديد برمز.</p><div className="row"><Btn kind="bad" disabled={act.busy} onClick={() => act.run(async () => { await api(`/parent/children/${id}`, 'DELETE'); nav('/') })}>ألغِ المتابعة</Btn><Btn kind="quiet" onClick={() => setUn(false)}>تراجع</Btn></div></Modal>}</>}</Wait></div>
}

/** في حساب الطالب: من يتابعني؟ */
export function MyFamily() {
  const q = useLoad<any[]>('/me/guardians'), act = useAct(), [code, setCode] = useState('')
  return <section className="card stack" id="family"><div><h2>متابعة أهلي</h2><p className="muted">أعطِ الرمز لأبيك أو أمك ليريا تقدّمك وتسميعك. يعمل مرة واحدة خلال ثلاثة أيام.</p></div>
    {q.data?.map(g => <div className="row between" key={g.id}><span><strong>{g.name}</strong> <span className="muted small">يتابعك منذ {when(g.created_at)}</span></span><Btn kind="quiet sm" disabled={act.busy} aria-label={`أوقف متابعة ${g.name}`} onClick={() => act.run(async () => { await api('/me/guardians/' + g.id, 'DELETE'); await q.load() }, 'توقفت المتابعة')}>أوقف المتابعة</Btn></div>)}
    {code && <p className="codebox" dir="ltr" aria-live="polite">{code}</p>}<div><Btn kind="quiet" icon="key" disabled={act.busy} onClick={() => act.run(async () => setCode((await api('/me/guardians/code', 'POST', {})).code))}>{code ? 'أنشئ رمزًا آخر' : 'أنشئ رمزًا'}</Btn></div></section>
}
