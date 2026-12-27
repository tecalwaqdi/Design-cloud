import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { FEATURES, type Feature } from '../../shared/config'
import { Dots } from '../dots'
import { Btn, Check, Field, Icon, Logo, type Need, SIZES, api, useAct, useApp } from '../core'

const Top = ({ children }: { children?: React.ReactNode }) => { const { settings } = useApp(); return <div className="pubtop"><Link to="/" className="brand"><Logo />{settings.name}</Link><div className="row">{children}</div></div> }

const TYPE_ART: Record<string, string[]> = { deaf: ['hand', 'ear'], mute: ['lips', 'bubble'] }
/** رسم يتبدّل لكل نوع */
export function TypeArt({ k, n = 40 }: { k: string; n?: number }) {
  const list = TYPE_ART[k] ?? ['star'], [i, setI] = useState(0)
  useEffect(() => { if (list.length < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const t = setInterval(() => setI(x => x + 1), 3600); return () => clearInterval(t) }, [k]) // eslint-disable-line
  return <Dots art={list[i % list.length]} n={n} />
}
export function Landing() {
  const { needs, settings, needsSetup } = useApp(), open = settings.registration_open === '1'
  if (needsSetup) return <Navigate to="/setup" replace />
  return <main className="gate"><header><span className="brand"><Logo />{settings.name}</span><h1>{settings.slogan || settings.name}</h1></header>
    {needs.filter(n => n.enabled).map(n => <Link key={n.key} className="half field" data-type={n.key} to={open ? `/register?need=${n.key}` : '/login'}><TypeArt k={n.key} /><span className="halftext"><strong>{n.label}</strong><span>{n.description}</span><span className="btn">{open ? 'أنشئ حسابك' : 'ادخل'}<Icon n="next" /></span></span></Link>)}
    <Link className="gatelogin" to="/login">لدي حساب<b>دخول<Icon n="next" size={30} /></b></Link></main>
}

export function Login() {
  const { reload, needsSetup, settings } = useApp(), nav = useNavigate(), act = useAct(), [e, setE] = useState(''), [p, setP] = useState(''), [see, setSee] = useState(false), [forgot, setForgot] = useState(false), [sent, setSent] = useState(false), open = settings.registration_open === '1'
  if (needsSetup) return <Navigate to="/setup" replace />
  return <div className="signin"><div className="field ink"><Link className="brand" to="/"><Logo />{settings.name}</Link><TypeArt k={e.length % 2 ? 'mute' : 'deaf'} /></div><main><form className="stack" onSubmit={ev => { ev.preventDefault(); act.run(async () => { if (forgot) { await api('/auth/forgot', 'POST', { email: e }); setSent(true) } else { await api('/auth/login', 'POST', { email: e, password: p }); await reload(); nav('/') } }) }}>
    <h1>{forgot ? 'استعادة كلمة المرور' : 'تسجيل الدخول'}</h1>
    {sent ? <p className="notice ok">إن كان البريد مسجّلًا فقد وصل طلبك إلى الإدارة. ستعطيك كلمة مرور مؤقتة.</p> : <>
      {forgot && <p>اكتب بريدك ليصل الطلب إلى إدارة المنصة.</p>}
      <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={e} onChange={x => setE(x.target.value)} /></Field>
      {!forgot && <><Field label="كلمة المرور"><input required type={see ? 'text' : 'password'} dir="ltr" autoComplete="current-password" value={p} onChange={x => setP(x.target.value)} /></Field><Check label="أظهر كلمة المرور" checked={see} onChange={setSee} /></>}
      <Btn type="submit" kind="big full" disabled={act.busy}>{forgot ? 'أرسل الطلب' : 'ادخل'}<Icon n="next" /></Btn></>}
    <button type="button" className="link" onClick={() => { setForgot(!forgot); setSent(false) }}>{forgot ? 'رجوع إلى الدخول' : 'نسيت كلمة المرور؟'}</button>
    {open && <div className="newhere"><h2>حساب جديد</h2><Link className="btn quiet" to="/register">أنا طالب</Link><Link className="btn quiet" to="/register?role=parent">أنا ولي أمر</Link>{settings.teacher_signup === '1' && <Link className="btn quiet" to="/register?role=teacher">أنا معلم</Link>}</div>}
  </form></main></div>
}

export function NeedPicker({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const list = useApp().needs.filter(n => n.enabled)
  return <fieldset className="needs"><legend className="sr">نوع الطالب</legend>{list.map(x => <label key={x.key} className="need field" data-type={x.key}><input type="radio" name="need" required checked={value === x.key} onChange={() => onChange(x.key)} /><TypeArt k={x.key} n={26} /><span><strong>{x.label}</strong><small>{x.description}</small></span></label>)}</fieldset>
}
export const FeatureToggles = ({ n, over, onChange }: { n: Need; over: Partial<Record<Feature, boolean>>; onChange: (o: Partial<Record<Feature, boolean>>) => void }) =>
  <div className="grid2" style={{ gap: '0 1.5rem' }}>{(Object.keys(FEATURES) as Feature[]).map(f => <Check key={f} label={FEATURES[f][0]} hint={FEATURES[f][1]} checked={over[f] ?? n.features.includes(f)} onChange={v => onChange({ ...over, [f]: v })} />)}</div>


/** سؤال واحد لكل نوع يفتح الأدوات المناسبة */
const ASK: Record<string, [string, [string, string, string, Partial<Record<Feature, boolean>>][]]> = {
  deaf: ['كم تسمع؟', [['sign', 'لا أسمع', 'إشارة وصورة ولمس، دون صوت', {}], ['ear', 'أسمع قليلًا', 'ومعها صوت أقوى وأوضح', { audio: true, clarity: true, voice: true }]]],
  mute: ['كيف تعبّر؟', [['aac', 'بالكتابة واللمس', 'لوحة تواصل وتسميع باللمس', { voice: false }], ['voice', 'أحاول الكلام', 'ومعها تدريب النفَس والحروف', {}], ['sign', 'بالإشارة', 'ومعها قاموس الإشارة والتصوير', { sign: true, voice: false }]]] }
export function Register() {
  const { needs, settings, reload, size, setSize } = useApp(), nav = useNavigate(), act = useAct(), [params, setParams] = useSearchParams()
  const role = ['parent', 'teacher'].includes(params.get('role') ?? '') ? params.get('role')! : 'student', student = role === 'student', n = needs.find(x => x.key === params.get('need') && x.enabled), ask = n && ASK[n.key]
  const [sense, setSense] = useState(''), [ready, setReady] = useState(false), [f, setF] = useState({ name: '', email: '', password: '', grade: '', class_code: '' }), [consent, setConsent] = useState(false), [pending, setPending] = useState(false), set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const step = !student ? 'form' : !n ? 'type' : ask && !ready ? 'sense' : 'form', back = () => { if (ask && ready) setReady(false); else if (student) { setParams({}); setReady(false) } else nav('/login') }
  useEffect(() => { scrollTo(0, 0) }, [step])
  const frame = (art: string, kids: React.ReactNode) => <div className="signin" data-type={n?.key}><div className="field"><Link className="brand" to="/"><Logo />{settings.name}</Link><TypeArt k={art} /></div><main className="stack">{kids}</main></div>
  if (pending) return frame('', <><h1>وصل طلبك</h1><p>حسابك بانتظار موافقة الإدارة. يمكنك الدخول بعد الموافقة بالبريد وكلمة المرور نفسيهما.</p><Link className="btn" to="/login">صفحة الدخول</Link></>)
  if (settings.registration_open !== '1') return frame('', <><h1>التسجيل مغلق حاليًا</h1><p>تواصل مع إدارة المنصة لإنشاء حساب.</p><Link className="btn" to="/login">دخول</Link></>)
  if (step === 'type') return <main className="gate"><header><Link className="brand" to="/"><Logo />{settings.name}</Link><h1>من أنت؟</h1><p>اختر نوعك لتفتح لك الواجهة المناسبة. لا يمكن المتابعة دون اختيار.</p></header>
    {needs.filter(x => x.enabled).map(x => <button type="button" key={x.key} className="half field" data-type={x.key} onClick={() => { setSense(''); setParams({ need: x.key }) }}><TypeArt k={x.key} /><span className="halftext"><strong>{x.label}</strong><span>{x.description}</span><span className="btn">هذا أنا<Icon n="next" /></span></span></button>)}
    <Link className="gatelogin" to="/login">لدي حساب<b>دخول<Icon n="next" size={30} /></b></Link></main>
  const submit = () => act.run(async () => { const r = await api('/auth/register', 'POST', { ...f, role, need: n?.key ?? '', consent, prefs: { features: ask?.[1].find(x => x[0] === sense)?.[3] ?? {} } }); if (r.status === 'active') { await reload(); nav('/') } else setPending(true) })
  if (step === 'sense') return frame(n!.key, <><h1>{ask![0]}</h1><div className="senses">{ask![1].map(([k, l, h]) => <button key={k} type="button" aria-pressed={sense === k} onClick={() => setSense(k)}><Icon n={k as 'ear'} size={40} /><span><strong>{l}</strong><small>{h}</small></span></button>)}</div>
    <div className="stack tight"><h2>أي حجم تقرأه بسهولة؟</h2><div className="sizes" role="group" aria-label="حجم الخط">{SIZES.map((x, i) => <button key={x} type="button" aria-label={`الحجم ${i + 1}`} aria-pressed={size === x} style={{ fontSize: `${1.15 * x / size}rem` }} onClick={() => setSize(x)}>أبجد</button>)}</div></div>
    <Btn kind="big full" disabled={!sense} onClick={() => setReady(true)}>التالي<Icon n="next" /></Btn><button type="button" className="link" onClick={back}>غيّر النوع</button></>)
  return frame(n?.key ?? '', <form className="stack" onSubmit={e => { e.preventDefault(); submit() }}><div><h1>حساب جديد</h1><p className="picked">{student ? n!.label : role === 'parent' ? 'ولي أمر' : 'معلم'} <button type="button" className="link" onClick={back}>غيّر</button></p></div>
    {role === 'parent' && <p>بعد إنشاء حسابك تربطه بحساب ابنك أو ابنتك برمز يظهر في صفحة حساب الطالب.</p>}{role === 'teacher' && <p>يُفتح حساب المعلم بعد موافقة الإدارة، ثم تُربط به فصوله.</p>}
    <Field label="الاسم"><input required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></Field>
    <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
    <Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" dir="ltr" minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    {student && <details><summary>لدي رمز فصل من معلمي</summary><div className="grid2"><Field label="رمز الفصل"><input dir="ltr" maxLength={20} value={f.class_code} onChange={set('class_code')} /></Field><Field label="الصف"><input maxLength={60} value={f.grade} onChange={set('grade')} /></Field></div></details>}
    <Check checked={consent} onChange={setConsent} label={student ? 'أوافق على حفظ نوعي وتقدّمي' : 'أوافق على حفظ بياناتي'} hint={student ? 'يراها معلمي وإدارة المنصة ومن أربطه من أهلي فقط. إن كان الطالب صغيرًا فيوافق ولي أمره.' : role === 'teacher' ? 'وألتزم بسرية بيانات الطلاب.' : undefined} />
    <Btn type="submit" kind="big full" disabled={!consent || act.busy}>أنشئ الحساب<Icon n="next" /></Btn></form>)
}

export function Setup() {
  const { reload, needsSetup } = useApp(), nav = useNavigate(), act = useAct(), [f, setF] = useState({ key: '', name: '', email: '', password: '' }), set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  if (!needsSetup) return <Navigate to="/" replace />
  return <div className="signin"><div className="field ink"><TypeArt k="deaf" /></div><main><form className="stack" onSubmit={e => { e.preventDefault(); act.run(async () => { await api('/auth/setup', 'POST', f); await reload(); nav('/admin') }) }}><h1>إعداد المنصة</h1><p className="muted">أنشئ حساب المدير الأول. تُغلق هذه الصفحة بعد ذلك.</p>
    <Field label="مفتاح الإعداد" hint="القيمة المحفوظة باسم SETUP_KEY في الخادم"><input required type="password" dir="ltr" value={f.key} onChange={set('key')} /></Field><Field label="اسم المدير"><input required value={f.name} onChange={set('name')} /></Field><Field label="البريد الإلكتروني"><input required type="email" dir="ltr" value={f.email} onChange={set('email')} /></Field><Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" minLength={8} dir="ltr" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    <Btn type="submit" kind="big full" disabled={act.busy}>أنشئ حساب المدير</Btn></form></main></div>
}
