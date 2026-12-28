import { useEffect, useState } from 'react'
import { Btn, Icon, Modal } from './core'
/* يلتقط عرض التثبيت في أندرويد والكمبيوتر، ويشرح الخطوات على الآيفون لأن سفاري لا يتيح زرًا مباشرًا */
let offer: any = null; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f())
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; tell() })
addEventListener('appinstalled', () => { offer = null; tell() })
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function Install({ kind = 'quiet full' }: { kind?: string }) {
  const [, set] = useState(0), [open, setOpen] = useState(false)
  useEffect(() => { const f = () => set(n => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  if (installed()) return null
  const go = async () => { if (!offer) return setOpen(true); const o = offer; offer = null; await o.prompt(); tell() }
  const steps: [string, string, string?][] = ios()
    ? [['compass', 'افتح الرابط في سفاري', 'إن رأيت علامة البوصلة أسفل الشاشة فاضغطها أولًا'], ['iosshare', 'اضغط زر المشاركة', 'مربع يخرج منه سهم إلى أعلى. إن لم يظهر فاضغط النقاط الثلاث'], ['addhome', 'اختر «إضافة إلى الشاشة الرئيسية»', 'انزل في القائمة أو اضغط «عرض المزيد»'], ['check', 'اضغط «إضافة»', 'إن ظهر خيار «فتح كتطبيق ويب» فاتركه مفعّلًا']]
    : [['more', 'افتح قائمة المتصفح', 'النقاط الثلاث في كروم'], ['addhome', 'اختر «تثبيت التطبيق»', 'أو «إضافة إلى الشاشة الرئيسية»'], ['check', 'أكّد التثبيت']]
  return <><Btn kind={kind} icon="addhome" onClick={go}>ثبّت التطبيق على جهازك</Btn>
    {open && <Modal title="ثبّت تجسيد" onClose={() => setOpen(false)}><ol className="steps1">{steps.map(([i, t, h]) => <li key={t}><Icon n={i} size={26} /><div><strong>{t}</strong>{h && <p className="muted small">{h}</p>}</div></li>)}</ol><p className="muted">بعدها افتح تجسيد من أيقونته، وسجّل الدخول مرة واحدة.</p></Modal>}</>
}
