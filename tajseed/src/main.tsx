import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource-variable/readex-pro'
import '@fontsource/amiri-quran'
import './app.css'
import { MODULES, type Module } from '../shared/config'
import { Icon, Logo, Modal, Provider, api, isStaff, speak, useApp, useZone } from './core'
import { Landing, Login, Register, Setup } from './pages/Public'
import { Enrich, Hifz, Makhraj, Sign, Tilawah } from './pages/Learn'
import { Games, Journey } from './pages/Play'
import { Voice } from './pages/Voice'
import { Dict } from './pages/Dict'
import { Say } from './pages/Say'
import { Child, Children } from './pages/Family'
import { Recite } from './pages/Recite'
import { Noorani } from './pages/Noorani'
import { Aac, Achievements, Home, Learn, LiveList, Profile, Room, Suggestions } from './pages/Me'
type A = typeof import('./admin/Admin')
const adm = (k: keyof A) => lazy(async () => ({ default: (await import('./admin/Admin'))[k] as React.FC }))
const Reports = lazy(async () => ({ default: (await import('./admin/Reports')).Reports }))
const ReciteAdmin = lazy(async () => ({ default: (await import('./admin/Review')).ReciteAdmin }))
const ADMIN: { path: string; label: string; icon: string; el: React.ComponentType; teacher?: string; group: string }[] = [
  { path: '', label: 'نظرة عامة', icon: 'dash', el: adm('Overview'), teacher: 'نظرة عامة', group: 'المتابعة' },
  { path: 'users', label: 'المستخدمون', icon: 'users', el: adm('Users'), teacher: 'طلابي', group: 'المتابعة' },
  { path: 'recite', label: 'التسميع', icon: 'recite', el: ReciteAdmin, teacher: 'التسميع', group: 'المتابعة' },
  { path: 'reports', label: 'التقارير', icon: 'chart', el: Reports, teacher: 'التقارير', group: 'المتابعة' },
  { path: 'suggestions', label: 'الاقتراحات', icon: 'suggestions', el: adm('SuggestionsAdmin'), group: 'المتابعة' },
  { path: 'classes', label: 'الفصول', icon: 'class', el: adm('Classes'), group: 'التعليم' },
  { path: 'live', label: 'الحلقات', icon: 'live', el: adm('LiveAdmin'), teacher: 'الحلقات', group: 'التعليم' },
  { path: 'content', label: 'المحتوى', icon: 'content', el: adm('ContentAdmin'), teacher: 'المحتوى', group: 'التعليم' },
  { path: 'tasks', label: 'المهام اليومية', icon: 'tasks', el: adm('Tasks'), group: 'التعليم' },
  { path: 'badges', label: 'الشارات', icon: 'achievements', el: adm('Badges'), group: 'التعليم' },
  { path: 'needs', label: 'أنواع الطلاب', icon: 'sliders', el: adm('Needs'), group: 'المنصة' },
  { path: 'announcements', label: 'الإعلانات', icon: 'megaphone', el: adm('Announcements'), group: 'المنصة' },
  { path: 'settings', label: 'الإعدادات', icon: 'settings', el: adm('SettingsPage'), group: 'المنصة' },
  { path: 'audit', label: 'سجل الإدارة', icon: 'history', el: adm('Audit'), group: 'المنصة' }]
const Student = adm('Student'), Cells = adm('Cells')

type Item = { to: string; label: string; icon: string; group?: string; tab?: boolean }
/** أسماء قصيرة لشريط الجوال */
const SHORT: Record<string, string> = { 'التفسير بالإشارة': 'الإشارة', 'لوحة التواصل': 'التواصل', 'نظرة عامة': 'الرئيسية', 'مخارج الحروف': 'المخارج', 'تدريب الصوت': 'صوتي', 'القاعدة النورانية': 'النورانية', 'قاموس الإشارة': 'القاموس', 'الإثراء اللغوي': 'الإثراء' }
/** قائمة الطالب تتكوّن من ملف احتياجه: ما يناسبه أولًا */
function useStudentNav(): Item[] {
  const { has, me } = useApp(), out: Item[] = [{ to: '/', label: 'الرئيسية', icon: 'home', tab: true }, { to: '/learn', label: 'تعلّم', icon: 'learn', tab: true }]
  if (has('sign')) out.push({ to: '/sign', label: 'التفسير بالإشارة', icon: 'sign' })
  if (has('aac')) out.push({ to: '/aac', label: 'لوحة التواصل', icon: 'aac', tab: true })
  out.push({ to: '/journey', label: 'رحلة النور', icon: 'rocket' })
  if (me.modules.includes('hifz')) out.push({ to: '/game', label: 'تحدي الدقيقة', icon: 'clock' })
  if (has('voice')) out.push({ to: '/voice', label: 'تدريب الصوت', icon: 'voice' })
  for (const m of Object.keys(MODULES) as Module[]) { if (m === 'noorani' && has('sign')) out.push({ to: '/dict', label: 'قاموس الإشارة', icon: 'dict' }, { to: '/say', label: 'اكتب وشاهد', icon: 'pen' }); if (m === 'noorani' && has('articulation')) out.push({ to: '/makhraj', label: 'مخارج الحروف', icon: 'articulation' }); if (me.modules.includes(m)) out.push({ to: '/' + m, label: MODULES[m], icon: m, tab: m === 'achievements' }) }
  return out
}
/** زر ثابت يقرأ الصفحة لمن فعّله من حسابه */
export function Tools() {
  const { toast, has } = useApp(), [on, setOn] = useState(false), loc = useLocation()
  useEffect(() => () => { window.speechSynthesis?.cancel(); setOn(false) }, [loc.pathname])
  const read = () => {
    if (on) { speechSynthesis.cancel(); return setOn(false) }
    const w = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT), out: string[] = []
    // لا يُقرأ القرآن بصوت آلي؛ له زر «استمع» بصوت القارئ
    while (w.nextNode()) { const p = w.currentNode.parentElement!; if (!p.closest('.quran,.word,.target,select,[aria-hidden=true]')) out.push(w.currentNode.textContent!.trim()) }
    if (!speak(out.filter(Boolean).join('، '))) return toast('القراءة الصوتية غير متاحة في هذا المتصفح.', true)
    setOn(true); const t = setInterval(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) { clearInterval(t); setOn(false) } }, 500)
  }
  if (!has('narration')) return null
  return <button type="button" className="fab noprint" aria-label={on ? 'أوقف القراءة' : 'اقرأ لي الصفحة'} aria-pressed={on} onClick={read}><Icon n={on ? 'pause' : 'speaker'} size={28} /></button>
}
function Shell({ items, home }: { items: Item[]; home: string }) {
  const { user, settings, needs, me, setView, reload } = useApp(), zone = useZone(), student = items.some(i => i.tab), [more, setMore] = useState(false), loc = useLocation(), main = useRef<HTMLElement>(null), first = useRef(true), staff = isStaff(user), admin = loc.pathname.startsWith('/admin')
  useEffect(() => { setMore(false); scrollTo(0, 0); if (first.current) first.current = false; else main.current?.focus({ preventScroll: true }) }, [loc.pathname])
  const out = async () => { await api('/auth/logout', 'POST', {}).catch(() => {}); await reload() }
  const link = (i: Item) => <NavLink key={i.to} to={i.to} end={i.to === home} className="nav"><Icon n={i.icon} />{i.label}</NavLink>
  const tabs = student ? items.filter(i => i.tab) : items.slice(0, 4), inLearn = !!zone && !tabs.some(i => i.to === '/' + zone)
  const foot = <>{staff && <NavLink to={home === '/' ? '/admin' : '/view'} className="nav"><Icon n="eye" />{home === '/' ? 'لوحة الإدارة' : 'عاين واجهة الطالب'}</NavLink>}<NavLink to={staff ? '/admin/profile' : '/profile'} className="nav"><Icon n="user" />حسابي</NavLink><button type="button" className="nav" onClick={out}><Icon n="logout" />خروج</button></>
  const list = (k: string) => items.map((i, n) => <div key={k + i.to}>{i.group && i.group !== items[n - 1]?.group && <p className="ngroup">{i.group}</p>}{link(i)}</div>)
  return <div className={'shell' + (admin ? ' admin' : '')}><a className="skip" href="#main">انتقل إلى المحتوى</a>
    <nav className="side" aria-label="الأقسام"><Link className="brand" to={home}><Logo />{settings.name}</Link>{list('s')}<div className="nfoot">{foot}</div></nav>
    <main className="main" id="main" ref={main} tabIndex={-1}>
      {(admin || !student) && <div className="top noprint"><Link className="brand" to={home}><Logo size={28} />{settings.name}</Link></div>}<Tools />
      {staff && !admin && <div className="peekbar noprint" role="group" aria-label="الواجهة التي تعاينها">{needs.map(n => <button key={n.key} type="button" aria-pressed={me.key === n.key} onClick={() => setView(n.key)}>{n.label}</button>)}</div>}
      {user!.must_change && <p className="notice"><Icon n="key" /><span>كلمة مرورك مؤقتة. <Link to={staff ? '/admin/profile' : '/profile'}>غيّرها الآن</Link></span></p>}<Suspense fallback={<p className="empty" role="status">جارٍ التحميل…</p>}><Outlet /></Suspense></main>
    <nav className="tabs" aria-label="الأقسام الرئيسية">{tabs.map(i => <NavLink key={i.to} to={i.to} end={i.to === home} className={({ isActive }) => isActive || (i.to === '/learn' && inLearn) ? 'active' : ''}><Icon n={i.icon} size={25} />{SHORT[i.label] ?? i.label}</NavLink>)}{student && !staff ? <NavLink to="/profile"><Icon n="user" size={25} />حسابي</NavLink> : <button type="button" onClick={() => setMore(true)}><Icon n="more" size={25} />المزيد</button>}</nav>
    {more && <Modal title="كل الأقسام" onClose={() => setMore(false)}><nav>{list('m')}{foot}</nav></Modal>}</div>
}
function App() {
  const { user } = useApp(), student = useStudentNav()
  if (!user) return <Routes><Route path="/" element={<Landing />} /><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/setup" element={<Setup />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>
  const learn = <><Route path="/tilawah" element={<Tilawah />} /><Route path="/recite" element={<Recite />} /><Route path="/learn" element={<Learn />} /><Route path="/voice" element={<Voice />} /><Route path="/dict" element={<Dict />} /><Route path="/say" element={<Say />} /><Route path="/hifz" element={<Hifz />} /><Route path="/makhraj" element={<Makhraj />} /><Route path="/noorani" element={<Noorani />} /><Route path="/enrich" element={<Enrich />} /><Route path="/sign" element={<Sign />} /><Route path="/aac" element={<Aac />} /><Route path="/live" element={<LiveList />} /><Route path="/live/:id" element={<Room />} /><Route path="/achievements" element={<Achievements />} /><Route path="/journey" element={<Journey />} /><Route path="/game" element={<Games />} /><Route path="/suggestions" element={<Suggestions />} /></>
  if (user.role === 'student') return <Routes><Route element={<Shell items={student} home="/" />}><Route path="/" element={<Home />} />{learn}<Route path="/profile" element={<Profile />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>
  if (user.role === 'parent') return <Routes><Route element={<Shell items={[{ to: '/', label: 'أبنائي', icon: 'users' }, { to: '/suggestions', label: 'اقتراحاتي', icon: 'suggestions' }]} home="/" />}><Route path="/" element={<Children />} /><Route path="/child/:id" element={<Child />} /><Route path="/suggestions" element={<Suggestions />} /><Route path="/profile" element={<Profile />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>
  const pages = ADMIN.filter(p => user.role === 'admin' || p.teacher)
  return <Routes><Route element={<Shell home="/admin" items={pages.map(p => ({ to: '/admin' + (p.path && '/' + p.path), label: user.role === 'admin' ? p.label : p.teacher!, icon: p.icon, group: p.group }))} />}>{pages.map(p => <Route key={p.path} path={'/admin' + (p.path && '/' + p.path)} element={<p.el />} />)}<Route path="/admin/students/:id" element={<Student />} /><Route path="/admin/cells/:id" element={<Cells />} /><Route path="/admin/room/:id" element={<Room />} /><Route path="/admin/profile" element={<Profile />} /></Route>
    <Route element={<Shell items={student.map(i => i.to === '/' ? { ...i, to: '/view' } : i)} home="/" />}><Route path="/view" element={<Home />} />{learn}</Route>
    <Route path="*" element={<Navigate to="/admin" replace />} /></Routes>
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><Provider><App /></Provider></BrowserRouter>)
