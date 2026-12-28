import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { FEATURES, OWN, type Feature } from '../../shared/config'
import { Rosette } from '../motif'
import { Install } from '../install'
import { Btn, Check, Field, Icon, Logo, type Need, api, useAct, useApp } from '../core'

const Top = ({ children }: { children?: React.ReactNode }) => { const { settings } = useApp(); return <div className="pubtop"><Link to="/" className="brand"><Logo />{settings.name}</Link><div className="row">{children}</div></div> }

const Types = ({ to, pick }: { to?: (k: string) => string; pick?: (k: string) => void }) => <div className="types">{useApp().needs.filter(n => n.enabled).map(n => {
  const [who, how] = n.description.split(': '), body = <><Icon n={n.icon} size={34} /><span className="grow"><strong>{n.label}</strong><span>{who}</span>{how && <small>{how}</small>}</span><Icon n="next" size={24} /></>
  return to ? <Link key={n.key} className="type" data-type={n.key} to={to(n.key)}>{body}</Link> : <button key={n.key} type="button" className="type" data-type={n.key} onClick={() => pick!(n.key)}>{body}</button>
})}</div>
export function Landing() {
  const { settings, needsSetup } = useApp(), open = settings.registration_open === '1'
  if (needsSetup) return <Navigate to="/setup" replace />
  return <main className="gate navy"><Rosette /><header><span className="brand"><Logo />{settings.name}</span><Link className="btn quiet sm" to="/login">دخول</Link></header>
    <div className="gatebody"><div><h1>{settings.slogan || settings.name}</h1><p>اختر الطريقة التي تناسبك لنبدأ معًا</p></div><Types to={k => open ? `/register?need=${k}` : '/login'} /><p className="gatefoot">لديك حساب؟ <Link to="/login">سجّل الدخول</Link></p><Install /></div></main>
}
const Frame = ({ children, title, text }: { children: React.ReactNode; title: string; text?: React.ReactNode }) => { const name = useApp().settings.name; return <div className="signin"><header className="navy"><Rosette /><Link className="brand" to="/"><Logo />{name}</Link><div><h1>{title}</h1>{text && <p>{text}</p>}</div></header><main>{children}</main></div> }

export function Login() {
  const { reload, needsSetup, settings } = useApp(), nav = useNavigate(), act = useAct(), [e, setE] = useState(''), [p, setP] = useState(''), [see, setSee] = useState(false), [forgot, setForgot] = useState(false), [sent, setSent] = useState(false), open = settings.registration_open === '1'
  if (needsSetup) return <Navigate to="/setup" replace />
  return <Frame title={forgot ? 'استعادة كلمة المرور' : 'أهلًا بعودتك'} text={forgot ? 'اكتب بريدك ليصل الطلب إلى الإدارة' : 'سجّل الدخول لتكمل من حيث توقفت'}><form className="stack" onSubmit={ev => { ev.preventDefault(); act.run(async () => { if (forgot) { await api('/auth/forgot', 'POST', { email: e }); setSent(true) } else { await api('/auth/login', 'POST', { email: e, password: p }); await reload(); nav('/') } }) }}>
    {sent ? <p className="notice ok">إن كان البريد مسجّلًا فقد وصل طلبك إلى الإدارة. ستعطيك كلمة مرور مؤقتة.</p> : <>
      <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={e} onChange={x => setE(x.target.value)} /></Field>
      {!forgot && <><Field label="كلمة المرور"><input required type={see ? 'text' : 'password'} dir="ltr" autoComplete="current-password" value={p} onChange={x => setP(x.target.value)} /></Field><Check label="أظهر كلمة المرور" checked={see} onChange={setSee} /></>}
      <Btn type="submit" kind="big full" disabled={act.busy}>{forgot ? 'أرسل الطلب' : 'ادخل'}<Icon n="next" /></Btn></>}
    <button type="button" className="link" onClick={() => { setForgot(!forgot); setSent(false) }}>{forgot ? 'رجوع إلى الدخول' : 'نسيت كلمة المرور؟'}</button>
    {open && <div className="newhere"><h2>حساب جديد</h2><Link className="btn quiet" to="/register">أنا طالب</Link><Link className="btn quiet" to="/register?role=parent">أنا ولي أمر</Link>{settings.teacher_signup === '1' && <Link className="btn quiet" to="/register?role=teacher">أنا معلم</Link>}</div>}
    <Install />
  </form></Frame>
}

export function NeedPicker({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const list = useApp().needs.filter(n => n.enabled)
  return <fieldset className="needs"><legend className="sr">نوع الطالب</legend>{list.map(x => <label key={x.key} className="need" data-type={x.key}><input type="radio" name="need" required checked={value === x.key} onChange={() => onChange(x.key)} /><Icon n={x.icon} size={30} /><span><strong>{x.label}</strong><small>{x.description}</small></span></label>)}</fieldset>
}
export const FeatureToggles = ({ n, own, over, onChange }: { n: Need; own?: boolean; over: Partial<Record<Feature, boolean>>; onChange: (o: Partial<Record<Feature, boolean>>) => void }) =>
  <div className="grid2" style={{ gap: '0 1.5rem' }}>{(Object.keys(FEATURES) as Feature[]).filter(f => !own || (f !== 'highContrast' && f in OWN && (!OWN[f] || n.features.includes(OWN[f]!)))).map(f => <Check key={f} label={FEATURES[f][0]} hint={FEATURES[f][1]} checked={over[f] ?? n.features.includes(f)} onChange={v => onChange({ ...over, [f]: v })} />)}</div>


export function Register() {
  const { needs, settings, reload } = useApp(), nav = useNavigate(), act = useAct(), [params, setParams] = useSearchParams()
  const role = ['parent', 'teacher'].includes(params.get('role') ?? '') ? params.get('role')! : 'student', student = role === 'student', n = needs.find(x => x.key === params.get('need') && x.enabled)
  const [f, setF] = useState({ name: '', email: '', password: '', grade: '', class_code: '' }), [consent, setConsent] = useState(false), [pending, setPending] = useState(false), set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const pick = student && !n, back = () => student ? setParams({}) : nav('/login')
  useEffect(() => { scrollTo(0, 0) }, [pick])
  if (pending) return <Frame title="وصل طلبك"><div className="stack"><p>حسابك بانتظار موافقة الإدارة. يمكنك الدخول بعد الموافقة بالبريد وكلمة المرور نفسيهما.</p><Link className="btn" to="/login">صفحة الدخول</Link></div></Frame>
  if (settings.registration_open !== '1') return <Frame title="التسجيل مغلق حاليًا"><div className="stack"><p>تواصل مع إدارة المنصة لإنشاء حساب.</p><Link className="btn" to="/login">دخول</Link></div></Frame>
  if (pick) return <Frame title="كيف تحب أن تتعلم؟" text="اختر طريقتك لتفتح لك الواجهة المناسبة"><div className="stack"><Types pick={k => setParams({ need: k })} /><p className="gatefoot">لديك حساب؟ <Link to="/login">سجّل الدخول</Link></p></div></Frame>
  const submit = () => act.run(async () => { const r = await api('/auth/register', 'POST', { ...f, role, need: n?.key ?? '', consent }); if (r.status === 'active') { await reload(); nav('/') } else setPending(true) })
  return <Frame title="حساب جديد" text={<>{student ? n!.label : role === 'parent' ? 'ولي أمر' : 'معلم'} <button type="button" className="link" onClick={back}>غيّر</button></>}><form className="stack" onSubmit={e => { e.preventDefault(); submit() }}>
    {role === 'parent' && <p>بعد إنشاء حسابك تربطه بحساب ابنك أو ابنتك برمز يظهر في صفحة حساب الطالب.</p>}{role === 'teacher' && <p>يُفتح حساب المعلم بعد موافقة الإدارة، ثم تُربط به فصوله.</p>}
    <Field label="الاسم"><input required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></Field>
    <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
    <Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" dir="ltr" minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    {student && <details><summary>لدي رمز فصل من معلمي</summary><div className="grid2"><Field label="رمز الفصل"><input dir="ltr" maxLength={20} value={f.class_code} onChange={set('class_code')} /></Field><Field label="الصف"><input maxLength={60} value={f.grade} onChange={set('grade')} /></Field></div></details>}
    <Check checked={consent} onChange={setConsent} label={student ? 'أوافق على حفظ بياناتي وتقدّمي' : 'أوافق على حفظ بياناتي'} hint={student ? 'يراها معلمي وإدارة المنصة ومن أربطه من أهلي فقط. إن كان الطالب صغيرًا فيوافق ولي أمره.' : role === 'teacher' ? 'وألتزم بسرية بيانات الطلاب.' : undefined} />
    <Btn type="submit" kind="big full" disabled={!consent || act.busy}>أنشئ الحساب<Icon n="next" /></Btn></form></Frame>
}

export function Setup() {
  const { reload, needsSetup } = useApp(), nav = useNavigate(), act = useAct(), [f, setF] = useState({ key: '', name: '', email: '', password: '' }), set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  if (!needsSetup) return <Navigate to="/" replace />
  return <Frame title="إعداد المنصة" text="أنشئ حساب المدير الأول. تُغلق هذه الصفحة بعد ذلك."><form className="stack" onSubmit={e => { e.preventDefault(); act.run(async () => { await api('/auth/setup', 'POST', f); await reload(); nav('/admin') }) }}>
    <Field label="مفتاح الإعداد" hint="القيمة المحفوظة باسم SETUP_KEY في الخادم"><input required type="password" dir="ltr" value={f.key} onChange={set('key')} /></Field><Field label="اسم المدير"><input required value={f.name} onChange={set('name')} /></Field><Field label="البريد الإلكتروني"><input required type="email" dir="ltr" value={f.email} onChange={set('email')} /></Field><Field label="كلمة المرور" hint="8 أحرف على الأقل"><input required type="password" minLength={8} dir="ltr" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    <Btn type="submit" kind="big full" disabled={act.busy}>أنشئ حساب المدير</Btn></form></Frame>
}
