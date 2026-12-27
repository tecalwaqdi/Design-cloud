import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { FEATURES, type Feature } from '../../shared/config'
import { Scene } from '../fun'
import { ALL_SURAHS, Btn, Check, Field, Icon, Logo, type Need, api, useAct, useApp } from '../core'

const Top = ({ children }: { children?: React.ReactNode }) => { const { settings } = useApp(); return <div className="pubtop"><Link to="/" className="brand"><Logo />{settings.name}</Link><div className="row">{children}</div></div> }

/** معاينة حيّة لما ستبدو عليه الواجهة لكل احتياج */
function Preview({ n }: { n: Need }) {
  const f = (x: Feature) => n.features.includes(x)
  return <div className="preview" aria-label={`مثال لواجهة ${n.label}`} data-contrast={f('highContrast') ? '' : undefined} style={{ fontSize: f('bigText') ? '1.3rem' : undefined }}>
    <div className="row between"><strong>واجهة {n.label}</strong><Icon n={n.icon} /></div>
    {f('sign') && <div className="tile"><span className="ico"><Icon n="sign" /></span><span><strong>التفسير بالإشارة أولًا</strong><br /><span className="muted small">مقاطع مرئية لكل سورة</span></span></div>}
    {f('narration') && <div className="tile"><span className="ico"><Icon n="speaker" /></span><span><strong>اقرأ لي الصفحة</strong><br /><span className="muted small">وكل زر مسموع لقارئ الشاشة</span></span></div>}
    {f('aac') && <div className="row"><span className="chip gold"><Icon n="aac" size={18} />فهمت</span><span className="chip gold">أعد من فضلك</span><span className="chip gold">عندي سؤال</span></div>}
    <div className="card" style={{ textAlign: 'center' }}><p className="quran">{ALL_SURAHS.find(s => s.id === 112)!.ayahs[0]}</p>
      <div className="row" style={{ justifyContent: 'center' }}>{f('audio') && <span className="btn sm"><Icon n="play" size={18} />استمع</span>}<span className="btn quiet sm"><Icon n="check" size={18} />راجعتها</span></div></div>
    {f('articulation') && <p className="row small"><Icon n="articulation" />مخارج الحروف برسم الفم والمرآة</p>}
    {f('haptics') && <p className="row small"><Icon n="vibrate" />التنبيه بالاهتزاز بدل الصوت</p>}
    {f('highContrast') && <p className="row small"><Icon n="eye" />خط كبير وتباين عالٍ</p>}
  </div>
}

export function Landing() {
  const { needs, settings, needsSetup } = useApp(), list = needs.filter(n => n.enabled), [k, setK] = useState(list[0]?.key), n = list.find(x => x.key === k) ?? list[0]
  if (needsSetup) return <Navigate to="/setup" replace />
  return <div className="public"><Top><Link className="btn quiet sm" to="/login">دخول</Link></Top>
    <main className="stack" style={{ gap: '2.5rem' }}>
      <section className="hero"><div className="stack"><h1>{settings.slogan || settings.name}</h1>
        <p style={{ fontSize: '1.2rem' }}>أخبرنا كيف تتعلم، فتفتح لك المنصة الواجهة التي تناسبك: بالإشارة، أو بالصوت، أو باللمس، أو بالخط الكبير.</p>
        <div className="row"><Link className="btn big" to={`/register?need=${n?.key ?? ''}`}>أنشئ حسابك<Icon n="next" /></Link></div></div>
        <Scene day={.8} gifts={11} label="مشهد ينمو كلما تعلّم الطالب" /></section>
      <section className="stack"><h2>اختر حالتك وشاهد كيف تتغير الواجهة</h2><div className="pickshow"><div className="needs">{list.map(x => <button key={x.key} type="button" className={'need' + (x.key === n?.key ? ' on' : '')} aria-pressed={x.key === n?.key} onClick={() => setK(x.key)}><span className="ico"><Icon n={x.icon} size={26} /></span><span><strong>{x.label}</strong><small>{x.description}</small></span></button>)}</div>{n && <Preview n={n} />}</div></section>
    </main></div>
}

export function NeedPicker({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const list = useApp().needs.filter(n => n.enabled)
  return <fieldset className="needs"><legend className="sr">نوع الاحتياج</legend>{list.map(x => <label key={x.key} className="need"><input type="radio" name="need" checked={value === x.key} onChange={() => onChange(x.key)} /><span className="ico"><Icon n={x.icon} size={26} /></span><span><strong>{x.label}</strong><small>{x.description}</small></span></label>)}</fieldset>
}
export const FeatureToggles = ({ n, over, onChange }: { n: Need; over: Partial<Record<Feature, boolean>>; onChange: (o: Partial<Record<Feature, boolean>>) => void }) =>
  <div className="grid2" style={{ gap: '0 1.5rem' }}>{(Object.keys(FEATURES) as Feature[]).map(f => <Check key={f} label={FEATURES[f][0]} hint={FEATURES[f][1]} checked={over[f] ?? n.features.includes(f)} onChange={v => onChange({ ...over, [f]: v })} />)}</div>

export function Register() {
  const { needs, settings, reload } = useApp(), nav = useNavigate(), act = useAct()
  const q = new URLSearchParams(location.search).get('need') ?? ''
  const [step, setStep] = useState(0), [role, setRole] = useState('student'), [need, setNeed] = useState(needs.some(n => n.key === q && n.enabled) ? q : ''), [over, setOver] = useState<Partial<Record<Feature, boolean>>>({})
  const [f, setF] = useState({ name: '', email: '', password: '', grade: '', class_code: '' }), [consent, setConsent] = useState(false), [pending, setPending] = useState(false)
  const n = needs.find(x => x.key === need), student = role === 'student', set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const go = (s: number) => { setStep(s); scrollTo(0, 0) }
  if (pending) return <div className="public"><Top /><main className="auth slim card stack"><h1>وصل طلبك</h1><p>حسابك بانتظار موافقة الإدارة. يمكنك الدخول بعد الموافقة بالبريد وكلمة المرور نفسيهما.</p><Link className="btn" to="/login">صفحة الدخول</Link></main></div>
  if (settings.registration_open !== '1') return <div className="public"><Top /><main className="auth slim card stack"><h1>التسجيل مغلق حاليًا</h1><p>تواصل مع إدارة المنصة لإنشاء حساب.</p><Link className="btn" to="/login">دخول</Link></main></div>
  const submit = () => act.run(async () => { const r = await api('/auth/register', 'POST', { ...f, role, need, consent, prefs: { features: over } }); if (r.status === 'active') { await reload(); nav('/') } else setPending(true) })
  return <div className="public"><Top><Link className="btn quiet sm" to="/login">لدي حساب</Link></Top><main className="auth stack">
    <div className="steps" role="img" aria-label={`الخطوة ${step + 1} من ${student ? 3 : 2}`}>{(student ? [0, 1, 2] : [0, 2]).map(i => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
    {step === 0 && <><h1>{student ? 'كيف نهيّئ لك المنصة؟' : 'حساب جديد'}</h1>
      <div className="row" role="group" aria-label="نوع الحساب">{([['student', 'أنا طالب'], ['parent', 'أنا ولي أمر'], ...(settings.teacher_signup === '1' ? [['teacher', 'أنا معلم']] : [])]).map(([k, l]) => <Btn key={k} kind={role === k ? 'on' : 'quiet'} aria-pressed={role === k} onClick={() => setRole(k)}>{l}</Btn>)}</div>
      {student ? <NeedPicker value={need} onChange={k => { setNeed(k); setOver({}) }} /> : role === 'parent' ? <p className="notice">تتابع تقدّم أبنائك وردود معلميهم. بعد إنشاء حسابك تربطه بحساب الطالب برمز يظهر في صفحة حسابه.</p> : <p className="notice">حساب المعلم يُفتح بعد موافقة الإدارة، ثم تُربط به فصوله.</p>}
      <Btn kind="big" disabled={student && !need} onClick={() => go(student ? 1 : 2)}>التالي<Icon n="next" /></Btn></>}
    {step === 1 && n && <><h1>هذا ما سنفتحه لك</h1><p className="muted">اخترناه لك حسب «{n.label}». غيّر ما تشاء الآن أو لاحقًا من صفحة حسابي.</p><div className="card"><FeatureToggles n={n} over={over} onChange={setOver} /></div>
      <div className="row"><Btn kind="big" onClick={() => go(2)}>التالي<Icon n="next" /></Btn><Btn kind="quiet" onClick={() => go(0)}>رجوع</Btn></div></>}
    {step === 2 && <form className="stack" onSubmit={e => { e.preventDefault(); submit() }}><h1>بيانات الحساب</h1><div className="card stack">
      <Field label="الاسم"><input required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></Field>
      <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
      <Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" dir="ltr" minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
      {student && <div className="grid2"><Field label="الصف (اختياري)"><input maxLength={60} value={f.grade} onChange={set('grade')} /></Field><Field label="رمز الفصل (اختياري)" hint="يعطيك إياه معلمك"><input dir="ltr" maxLength={20} value={f.class_code} onChange={set('class_code')} /></Field></div>}
      <Check checked={consent} onChange={setConsent} label={student ? 'أوافق على حفظ نوع احتياجي وتقدّمي' : 'أوافق على حفظ بياناتي'} hint={student ? 'يراها معلمي وإدارة المنصة ومن أربطه من أهلي فقط. إن كان الطالب صغيرًا فيوافق ولي أمره.' : role === 'teacher' ? 'وألتزم بسرية بيانات الطلاب.' : undefined} /></div>
      <div className="row"><Btn type="submit" kind="big" disabled={!consent || act.busy}>أنشئ الحساب</Btn><Btn kind="quiet" onClick={() => go(student ? 1 : 0)}>رجوع</Btn></div></form>}
  </main></div>
}

export function Login() {
  const { reload, needsSetup, settings } = useApp(), nav = useNavigate(), act = useAct(), [e, setE] = useState(''), [p, setP] = useState(''), [forgot, setForgot] = useState(false), [sent, setSent] = useState(false)
  if (needsSetup) return <Navigate to="/setup" replace />
  return <div className="public"><Top>{settings.registration_open === '1' && <Link className="btn quiet sm" to="/register">حساب جديد</Link>}</Top><main className="auth slim"><form className="card stack" onSubmit={ev => { ev.preventDefault(); act.run(async () => { if (forgot) { await api('/auth/forgot', 'POST', { email: e }); setSent(true) } else { await api('/auth/login', 'POST', { email: e, password: p }); await reload(); nav('/') } }) }}>
    <h1>{forgot ? 'استعادة كلمة المرور' : 'دخول'}</h1>
    {sent ? <p className="notice ok">إن كان البريد مسجّلًا فقد وصل طلبك إلى الإدارة. ستعطيك كلمة مرور مؤقتة.</p> : <>
      {forgot && <p className="muted">اكتب بريدك ليصل الطلب إلى إدارة المنصة.</p>}
      <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={e} onChange={x => setE(x.target.value)} /></Field>
      {!forgot && <Field label="كلمة المرور"><input required type="password" dir="ltr" autoComplete="current-password" value={p} onChange={x => setP(x.target.value)} /></Field>}
      <Btn type="submit" kind="big full" disabled={act.busy}>{forgot ? 'أرسل الطلب' : 'ادخل'}</Btn></>}
    <button type="button" className="link" onClick={() => { setForgot(!forgot); setSent(false) }}>{forgot ? 'رجوع إلى الدخول' : 'نسيت كلمة المرور؟'}</button>
  </form></main></div>
}
export function Setup() {
  const { reload, needsSetup } = useApp(), nav = useNavigate(), act = useAct(), [f, setF] = useState({ key: '', name: '', email: '', password: '' }), set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  if (!needsSetup) return <Navigate to="/" replace />
  return <div className="public"><Top /><main className="auth slim"><form className="card stack" onSubmit={e => { e.preventDefault(); act.run(async () => { await api('/auth/setup', 'POST', f); await reload(); nav('/admin') }) }}><h1>إعداد المنصة</h1><p className="muted">أنشئ حساب المدير الأول. تُغلق هذه الصفحة بعد ذلك.</p>
    <Field label="مفتاح الإعداد" hint="القيمة المحفوظة باسم SETUP_KEY في الخادم"><input required type="password" dir="ltr" value={f.key} onChange={set('key')} /></Field><Field label="اسم المدير"><input required value={f.name} onChange={set('name')} /></Field><Field label="البريد الإلكتروني"><input required type="email" dir="ltr" value={f.email} onChange={set('email')} /></Field><Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" minLength={8} dir="ltr" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    <Btn type="submit" kind="big full" disabled={act.busy}>أنشئ حساب المدير</Btn></form></main></div>
}
