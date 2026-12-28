import { useState } from 'react'
import { type Content, Icon, Modal, useLoad } from './core'

/** سراج: فانوس يرافق الطالب، ويقول له معلومة كل يوم */
export const Lantern = ({ happy }: { happy?: boolean }) => <svg className="siraj" viewBox="0 0 120 150" aria-hidden>
  <path d="M60 6v10M50 16h20" stroke="#A87314" strokeWidth="4" strokeLinecap="round" fill="none" /><circle cx="60" cy="8" r="6" fill="none" stroke="#A87314" strokeWidth="3" />
  <path d="M34 36 60 16l26 20z" fill="#10283F" /><rect x="28" y="34" width="64" height="9" rx="4.500" fill="#A87314" />
  <path d="M32 43h56l8 62H24z" fill="#F0C36B" /><path d="M40 43h40l5 62H35z" fill="#FBE3AE" /><rect x="20" y="104" width="80" height="11" rx="5.500" fill="#A87314" /><path d="M30 115h60l-6 14H36z" fill="#10283F" />
  <circle cx="49" cy="70" r="4.500" fill="#10283F" /><circle cx="71" cy="70" r="4.500" fill="#10283F" />{happy ? <path d="M47 81q13 16 26 0z" fill="#10283F" /> : <path d="M50 83q10 8 20 0" stroke="#10283F" strokeWidth="3.500" strokeLinecap="round" fill="none" />}
  <path d="M96 84q14-4 14-22" stroke="#A87314" strokeWidth="5" strokeLinecap="round" fill="none" className="wave" /><path d="M24 84Q12 92 14 104" stroke="#A87314" strokeWidth="5" strokeLinecap="round" fill="none" />
</svg>
export function Siraj({ happy }: { happy: boolean }) {
  const q = useLoad<Content[]>('/content/fact'), [open, setOpen] = useState(false), l = q.data ?? [], d = new Date(), f = l[Math.floor((+d - d.getTimezoneOffset() * 6e4) / 864e5) % (l.length || 1)]
  if (!f) return null
  return <><button type="button" className="fact" onClick={() => setOpen(true)}><Lantern happy={happy} /><span className="grow"><strong>معلومة اليوم</strong><small>{f.title}</small></span><Icon n="next" /></button>
    {open && <Modal title={f.title} onClose={() => setOpen(false)}><div className="stack" style={{ justifyItems: 'center' }}><Lantern happy /><p style={{ fontSize: '1.15rem' }}>{f.body}</p></div></Modal>}</>
}
