import { useState } from 'react'
import { CHEERS, type CheerKind, ITEMS, levelOf } from '../shared/config'
import { Btn, Icon, Modal, api, useAct } from './core'

/* ——— المشهد: تشرق شمسه مع هدف اليوم، وتضيف كل هدية إليه شيئًا ——— */
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
const sky = (p: number, n: string, d: string, l: string) => p < .5 ? mix(n, d, p * 2) : mix(d, l, p * 2 - 1)
const Palm = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M0 0C3-14 2-28-2-42l5-1C8-28 8-13 6 0Z" fill="#8A5A2B" /><g fill="none" stroke="#1E8A54" strokeWidth="5" strokeLinecap="round"><path d="M1-43C-8-54-20-52-26-42M1-43C-6-46-18-42-20-30M1-43C10-55 22-52 27-41M1-43C9-46 19-41 21-29M1-43C0-54 4-60 11-62" /></g><circle cx="-2" cy="-39" r="3" fill="#C4601D" /><circle cx="4" cy="-38" r="3" fill="#C4601D" /></g>
const PART: Record<string, (night: number) => React.ReactNode> = {
  'نجوم': () => <g fill="#FFE38A">{[[70, 26], [120, 48], [200, 20], [252, 44], [318, 22]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" />)}</g>,
  'هلال': () => <path d="M352 28a17 17 0 1 0 14 26 14 14 0 1 1-14-26Z" fill="#FFF3C4" />,
  'سحابة': () => <g fill="#fff" opacity=".92"><path d="M92 62h52a12 12 0 0 0 0-24 19 19 0 0 0-36-6 15 15 0 0 0-16 30Z" /><path d="M268 80h34a8 8 0 0 0 0-16 13 13 0 0 0-24-4 10 10 0 0 0-10 20Z" opacity=".8" /></g>,
  'منارة': n => <g><path d="M336 134V78h16v56Z" fill="#F6EBD7" /><path d="M332 78h24v6h-24zM334 104h20v5h-20z" fill="#D9B26A" /><path d="M337 78c0-12 7-14 7-22 0 8 7 10 7 22Z" fill="#0B7A75" /><path d="M341 90h6v9h-6z" fill={n > .4 ? '#FFD34D' : '#7A6A4F'} /></g>,
  'قبة': n => <g><path d="M276 136v-26h52v26Z" fill="#FBF3E4" /><path d="M280 110c0-26 22-24 22-40 0 16 22 14 22 40Z" fill="#12948D" /><path d="M296 136v-10a6 6 0 0 1 12 0v10Z" fill={n > .4 ? '#FFD34D' : '#7A6A4F'} /></g>,
  'خيمة': () => <g><path d="M206 152 234 116l28 36Z" fill="#E8604C" /><path d="M224 152 234 116l10 36Z" fill="#FFD9A0" /><path d="M231 152 234 130l3 22Z" fill="#6B2C1F" /></g>,
  'جدول ماء': () => <path d="M176 146c-14 12 22 16 4 28-14 9-26 12-34 28h64c-2-14 22-18 14-30-7-11-34-12-48-26Z" fill="#3DB5DE" />,
  'جسر': () => <g fill="none" stroke="#9A5B2A" strokeWidth="6" strokeLinecap="round"><path d="M138 178c20-17 62-17 82 0" /><path d="M150 170v-11M178 164v-12M208 169v-11M150 159c18-9 40-9 58-1" strokeWidth="3.500" /></g>,
  'شجرة': () => <g><path d="M112 156h8v-24h-8Z" fill="#7A4A22" /><circle cx="116" cy="118" r="20" fill="#2F9E5A" /><circle cx="102" cy="126" r="12" fill="#3DB26B" /><circle cx="131" cy="126" r="12" fill="#258A4C" /></g>,
  'نخلة': () => <><Palm x={44} y={164} k={1.15} /><Palm x={74} y={168} k={.8} /></>,
  'فانوس': n => <g>{n > .3 && <circle cx="268" cy="172" r="26" fill="#FFD34D" opacity=".35" />}<path d="M260 186h16l-2-20h-12Z" fill="#FFC73A" stroke="#8A5600" strokeWidth="2" /><path d="M258 188h20M262 165c0-8 12-8 12 0M268 158v-5" stroke="#8A5600" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
  'زهور': () => <g>{[[20, 184, '#E8604C'], [92, 186, '#FFC73A'], [112, 178, '#F58FB0'], [306, 178, '#E8604C'], [330, 188, '#FFC73A'], [352, 176, '#F58FB0'], [376, 186, '#fff']].map(([x, y, c]) => <g key={x as number}><path d={`M${x} ${y}v10`} stroke="#1C7A44" strokeWidth="2.5" /><circle cx={x} cy={y} r="5.500" fill={c as string} /><circle cx={x} cy={y} r="2" fill="#7A3B00" /></g>)}</g>,
}
const ORDER = ['نجوم', 'هلال', 'سحابة', 'منارة', 'قبة', 'خيمة', 'جدول ماء', 'جسر', 'شجرة', 'نخلة', 'فانوس', 'زهور'] // الأبعد أولًا
export function Scene({ day, gifts, label }: { day: number; gifts: number; label?: string }) {
  const p = Math.max(0, Math.min(1, day)), night = 1 - p, have = new Set(ITEMS.slice(0, gifts)), sun = 150 - p * 104, id = 'sk' + Math.round(p * 100)
  return <svg className="scene" viewBox="0 0 400 200" role="img" aria-label={label ?? 'مشهدك'} preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky(p, '#1B2A63', '#5C6BC4', '#58BDEB')} /><stop offset=".75" stopColor={sky(p, '#4A5CA8', '#FFB27A', '#CDEFFB')} /></linearGradient></defs>
    <rect width="400" height="200" fill={`url(#${id})`} /><g fill="#fff" opacity={Math.max(0, night * 1.3 - .4)}>{[[28, 30], [66, 62], [140, 22], [182, 58], [226, 30], [290, 24], [330, 66], [382, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.800" />)}</g>
    <g className="sun" style={{ transform: `translateY(${sun}px)` }}><circle cx="200" cy="0" r="46" fill="#FFE38A" opacity=".35" /><circle cx="200" cy="0" r="30" fill="#FFC73A" /></g>
    {ORDER.slice(0, 3).map(k => have.has(k) && <g key={k}>{PART[k](night)}</g>)}
    <path d="M0 146c60-34 120-26 180-6s140 18 220-14v74H0Z" fill={mix('#1F6B62', '#7CCB8E', p)} />{ORDER.slice(3, 6).map(k => have.has(k) && <g key={k}>{PART[k](night)}</g>)}
    <path d="M0 168c70-22 150-12 210-4s130 2 190-14v50H0Z" fill={mix('#14524C', '#4FB36B', p)} />{ORDER.slice(6).map(k => have.has(k) && <g key={k}>{PART[k](night)}</g>)}</svg>
}

/** وسام المستوى: شعاع لكل مستوى */
export const Medal = ({ n, size = 64 }: { n: number; size?: number }) => <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>{Array.from({ length: 10 }, (_, i) => <path key={i} transform={`rotate(${i * 36} 32 32)`} d="M32 1.500 37 14H27Z" fill={i < n ? '#FF9F1C' : 'var(--line)'} />)}<circle cx="32" cy="32" r="19" fill="#FFC73A" stroke="#fff" strokeWidth="3" /><text x="32" y="39.500" textAnchor="middle" fontSize="21" fontWeight="800" fill="#5A3A00">{n}</text></svg>
export function LevelBar({ points }: { points: number }) {
  const l = levelOf(points), p = l.to ? (points - l.from) / (l.to - l.from) : 1
  return <div className="level"><Medal n={l.n} /><div className="grow"><strong>مستوى {l.name}</strong><div className="bar sunny"><i style={{ width: `${p * 100}%` }} /></div><small>{l.to ? `بقي ${l.to - points} نقطة لتصل إلى «${l.next}»` : 'بلغت أعلى مستوى'}</small></div></div>
}

/* ——— بطاقات التشجيع ——— */
const CHEER: Record<CheerKind, [string, string]> = { star: ['star', '#FFC73A'], heart: ['heart', '#F58FB0'], strong: ['flame', '#FF9F68'], light: ['sparkles', '#8FD9C8'], up: ['rocket', '#A9C6FF'] }
export const CheerCard = ({ c, children }: { c: { kind: string; note: string; name: string | null }; children?: React.ReactNode }) => { const [i, bg] = CHEER[c.kind as CheerKind] ?? CHEER.star; return <div className="cheer"><span className="sticker" style={{ background: bg }}><Icon n={i} size={34} /></span><div className="grow"><strong>{CHEERS[c.kind as CheerKind]}</strong>{c.note && <p>{c.note}</p>}<small>من {c.name ?? 'المنصة'}</small></div>{children}</div> }
export function CheerForm({ path, name }: { path: string; name: string }) {
  const act = useAct(), [kind, setKind] = useState<CheerKind>('star'), [note, setNote] = useState('')
  return <form className="card stack noprint" onSubmit={e => { e.preventDefault(); act.run(async () => { await api(path, 'POST', { kind, note }); setNote('') }, 'وصلت بطاقتك') }}><div><h2>شجّع {name}</h2><p className="muted">تظهر البطاقة أول ما يفتح المنصة.</p></div>
    <div className="stickers" role="group" aria-label="البطاقة">{(Object.keys(CHEERS) as CheerKind[]).map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}><span className="sticker" style={{ background: CHEER[k][1] }}><Icon n={CHEER[k][0]} size={28} /></span>{CHEERS[k]}</button>)}</div>
    <label className="field"><span>كلمة منك (اختياري)</span><input value={note} maxLength={150} onChange={e => setNote(e.target.value)} /></label><Btn type="submit" icon="send" disabled={act.busy}>أرسل البطاقة</Btn></form>
}

/* ——— الاحتفال ——— */
export type Party = { icon: string; title: string; text: string; level?: number; gifts?: number }
export function Celebrate({ p, more, onClose }: { p: Party; more: number; onClose: () => void }) {
  return <Modal title={p.title} onClose={onClose} plain><div className="party"><div className="confetti" aria-hidden>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#FFC73A', '#E8604C', '#12948D', '#6A8BFF', '#F58FB0'][i % 5], animationDelay: `${(i % 7) * .09}s` }} />)}</div>
    {p.gifts ? <Scene day={1} gifts={p.gifts} label={`مشهدك وفيه ${ITEMS[Math.min(p.gifts, ITEMS.length) - 1]}`} /> : p.level ? <Medal n={p.level} size={140} /> : <span className="sticker xl"><Icon n={p.icon} size={64} /></span>}
    <h2>{p.title}</h2><p>{p.text}</p><Btn kind="big full" autoFocus onClick={onClose}>{more ? 'وأيضًا…' : 'رائع'}</Btn></div></Modal>
}
