import { useEffect, useRef, useState } from 'react'
import { CHEERS, type CheerKind, levelOf } from '../shared/config'
import { Btn, Icon, api, useAct } from './core'
import { Dots } from './dots'

/** وسام المستوى: عشر نقاط تُضاء مع كل مستوى */
export const Medal = ({ n, size = 88 }: { n: number; size?: number }) => <svg className="medal" width={size} height={size} viewBox="0 0 88 88" aria-hidden>{Array.from({ length: 10 }, (_, i) => <path key={i} className={i < n ? 'on' : ''} transform={`rotate(${i * 36} 44 44)`} d="M44 0 50 6 44 12 38 6Z" />)}<path className="core" d="M44 17 71 44 44 71 17 44Z" /><text x="44" y="53" textAnchor="middle">{n}</text></svg>
export function LevelBar({ points }: { points: number }) {
  const l = levelOf(points), p = l.to ? (points - l.from) / (l.to - l.from) : 1
  return <div className="level"><Medal n={l.n} /><div className="grow"><strong>{l.name}</strong><div className="bar"><i style={{ width: `${p * 100}%` }} /></div><p>{l.to ? `بقي ${l.to - points} نقطة لتصل إلى «${l.next}»` : 'بلغت أعلى مستوى'}</p></div></div>
}

/* ——— بطاقات التشجيع ——— */
const CHEER: Record<CheerKind, string> = { star: 'star', heart: 'heart', strong: 'flame', light: 'sparkles', up: 'rocket' }
export const CheerCard = ({ c, children }: { c: { kind: string; note: string; name: string | null }; children?: React.ReactNode }) => { return <div className="cheer"><span className="sticker"><Icon n={CHEER[c.kind as CheerKind] ?? 'star'} size={34} /></span><div className="grow"><strong>{CHEERS[c.kind as CheerKind]}</strong>{c.note && <p>{c.note}</p>}<small>من {c.name ?? 'المنصة'}</small></div>{children}</div> }
export function CheerForm({ path, name }: { path: string; name: string }) {
  const act = useAct(), [kind, setKind] = useState<CheerKind>('star'), [note, setNote] = useState('')
  return <form className="card stack noprint" onSubmit={e => { e.preventDefault(); act.run(async () => { await api(path, 'POST', { kind, note }); setNote('') }, 'وصلت بطاقتك') }}><div><h2>شجّع {name}</h2><p className="muted">تظهر البطاقة أول ما يفتح المنصة.</p></div>
    <div className="stickers" role="group" aria-label="البطاقة">{(Object.keys(CHEERS) as CheerKind[]).map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}><Icon n={CHEER[k]} size={32} />{CHEERS[k]}</button>)}</div>
    <label className="field"><span>كلمة منك (اختياري)</span><input value={note} maxLength={150} onChange={e => setNote(e.target.value)} /></label><Btn type="submit" icon="send" disabled={act.busy}>أرسل البطاقة</Btn></form>
}

/* ——— الاحتفال: شاشة كاملة تُضاء نقاطها ——— */
export type Party = { art: string; title: string; text: string; level?: number }
export function Celebrate({ p, more, onClose }: { p: Party; more: number; onClose: () => void }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} className="party" aria-label={p.title} onCancel={e => { e.preventDefault(); onClose() }}>{p.level ? <Medal n={p.level} size={260} /> : <Dots art={p.art} n={34} />}<div><h2>{p.title}</h2><p>{p.text}</p></div><Btn kind="big full" autoFocus onClick={onClose}>{more ? 'وأيضًا' : 'أكمل'}<Icon n="next" /></Btn></dialog>
}
