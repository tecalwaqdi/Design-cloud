import { useEffect, useRef, useState } from 'react'
import { HARAKAT, type Haraka, baseLetter, compose, rhythm, uthmani, voweled } from '../../shared/compose'
import { LETTERS } from '../../shared/config'
import { resolveMedia } from '../../shared/embed'
import { Btn, type Content, Empty, Head, Icon, Video, Wait, shuffle, useApp, useLoad, useRecorder } from '../core'
import { Mouth, letterInfo } from '../letters'
import { Compare, Scope, SoundBox, sound } from '../sound'

export const clipsOf = (c: Content): Record<string, string> => { try { return JSON.parse(c.clips || '{}') } catch { return {} } }
const COLOR: Partial<Record<Haraka, string>> = { fatha: 'var(--lips)', fathatan: 'var(--lips)', dagger: 'var(--lips)', kasra: 'var(--jawf)', kasratan: 'var(--jawf)', damma: 'var(--tongue)', dammatan: 'var(--tongue)', shadda: 'var(--throat)' }

/** شكل الشفتين من الأمام مع كل حركة */
const Lips = ({ kind }: { kind: 'open' | 'spread' | 'round' }) => {
  const [rx, ry, ix, iy] = { open: [27, 21, 18, 13], spread: [33, 12, 25, 4.500], round: [17, 16, 6, 6] }[kind]
  return <svg width="76" height="50" viewBox="0 0 76 50" aria-hidden><ellipse cx="38" cy="25" rx={rx} ry={ry} fill="#C9626B" stroke="#7E2C38" strokeWidth="2" /><ellipse cx="38" cy="25" rx={ix} ry={iy} fill="#4A1620" />{kind !== 'round' && <rect x={38 - ix * .62} y={25 - iy * .82} width={ix * 1.24} height={iy * .42} fill="#fff" rx="1" />}</svg>
}

/** البطاقة مفككة: الحرف، ثم حركته، وشكل الشفتين معها */
export function Parts({ cell }: { cell: string }) {
  const parts = compose(cell)
  return <ul className="parts">{parts.map((p, i) => <li key={i}><span className="pletter">{p.letter}</span><span><strong>{p.name}</strong>{p.madd && <small>حرف مد: أطل الصوت</small>}{p.silent && <small>يُكتب ولا يُنطق وحده</small>}
    {p.marks.map(m => { const h = HARAKAT[m]; return <span key={m} className="pmark"><b style={{ color: COLOR[m] }} aria-hidden>{'ـ' + h.mark}</b><span><strong>{h.name}</strong><small>{h.look}</small></span>{h.lips && <Lips kind={h.lips} />}</span> })}</span></li>)}</ul>
}

/** الإيقاع: كتل بطول المقاطع تضيء بالتتابع، ومعها اهتزاز لمن فعّله */
export function Rhythm({ cell }: { cell: string }) {
  const r = rhythm(compose(cell)), { has } = useApp(), [at, setAt] = useState(-1), ts = useRef<number[]>([])
  const stop = () => { ts.current.forEach(clearTimeout); ts.current = [] }
  useEffect(() => { stop(); setAt(-1); return stop }, [cell])
  const go = () => { stop(); let t = 0; r.forEach((x, i) => { ts.current.push(window.setTimeout(() => setAt(i), t)); t += x.ms + 130 }); ts.current.push(window.setTimeout(() => setAt(-1), t)); if (has('haptics')) navigator.vibrate?.(r.flatMap(x => [x.ms, 130])) }
  return <div className="stack tight"><div className="rhythm" aria-hidden>{r.map((x, i) => <span key={i} className={i === at ? 'on' : ''} style={{ flexGrow: x.ms }}>{x.label}</span>)}</div><Btn kind="quiet" icon={has('haptics') ? 'vibrate' : 'wave'} onClick={go}>{has('haptics') ? 'اشعر بالإيقاع' : 'شاهد الإيقاع'}</Btn></div>
}

function Lesson({ c, onDone, onClose }: { c: Content; onDone: () => void; onClose: () => void }) {
  const { has, toast } = useApp(), cells = c.data.split(/\s+/).filter(Boolean), clips = clipsOf(c), audio = has('audio'), [i, setI] = useState(0), [seen, setSeen] = useState(new Set([0])), [auto, setAuto] = useState(false), [test, setTest] = useState(false), [mine, setMine] = useState(''), [blob, setBlob] = useState<Blob>()
  const cell = cells[i], clip = clips[cell], m = clip ? resolveMedia(clip) : null, first = compose(cell)[0], letter = first && baseLetter(first.letter), el = useRef<HTMLAudioElement | null>(null), autoRef = useRef(auto); autoRef.current = auto
  const rec = useRecorder(b => { setBlob(b); setMine(URL.createObjectURL(b)) })
  const go = (n: number) => { setI(n); setSeen(s => new Set(s).add(n)) }
  const play = (src: string, end?: () => void) => { el.current?.pause(); const a = sound(src, has('clarity'), !/^(\/api\/|blob:)/.test(src)); el.current = a; a.onended = () => { if (el.current === a) end?.() }; a.onerror = () => { if (el.current === a) { setAuto(false); toast('تعذّر تشغيل الصوت.', true) } }; a.play().catch(e => { if (el.current === a && e.name !== 'AbortError') { setAuto(false); toast('تعذّر تشغيل الصوت.', true) } }) }
  useEffect(() => () => { el.current?.pause(); el.current = null }, [])
  useEffect(() => () => { if (mine) URL.revokeObjectURL(mine) }, [mine])
  useEffect(() => { setMine(''); setBlob(undefined); el.current?.pause() }, [i])
  // العرض المتتابع: ينتظر نهاية الصوت إن وُجد، وإلا ينتقل بعد مهلة كافية للنظر
  useEffect(() => {
    if (!auto) { el.current?.pause(); return }
    const next = () => { if (!autoRef.current) return; if (i < cells.length - 1) go(i + 1); else setAuto(false) }
    let t = 0; if (audio && m?.kind === 'audio') play(m.src, () => { t = window.setTimeout(next, 900) }); else t = window.setTimeout(next, 3500)
    return () => clearTimeout(t)
  }, [auto, i]) // eslint-disable-line
  if (test) return <Test c={c} cells={cells} clips={audio ? clips : {}} play={play} onDone={onDone} onClose={() => setTest(false)} />
  return <div className={'stack' + (uthmani(c.data) ? ' qf' : '')}><div className="row between"><h1>{c.title}</h1><Btn kind="quiet sm" onClick={onClose}>كل الدروس</Btn></div>{c.body && <p>{c.body}</p>}
    <div className="grid2"><section className="card stack"><div className="bigcell" aria-live="polite">{cell}</div>
      <div className="row between pager"><Btn kind="quiet" disabled={i === 0} onClick={() => { setAuto(false); go(i - 1) }}><Icon n="back" />السابقة</Btn><span className="num muted">{i + 1} من {cells.length}</span><Btn disabled={i === cells.length - 1} onClick={() => { setAuto(false); go(i + 1) }}>التالية<Icon n="next" /></Btn></div>
      {m?.kind === 'video' && <Video key={clip} url={clip} title={`نطق ${cell}`} />}
      <div className="row">{audio && m?.kind === 'audio' && <><Btn icon="play" onClick={() => { setAuto(false); play(m.src) }}>استمع</Btn><Btn kind="quiet" icon="repeat" onClick={() => { setAuto(false); let n = 0; const again = () => { if (n++ < 3) play(m.src, () => setTimeout(() => el.current && again(), 700)) }; again() }}>كررها 3 مرات</Btn></>}<Btn kind={auto ? 'on' : 'quiet'} icon={auto ? 'pause' : 'play'} aria-pressed={auto} onClick={() => setAuto(!auto)}>{auto ? 'أوقف العرض' : 'اعرض الدرس كله'}</Btn></div>
      {voweled(compose(cell)) && <Rhythm cell={cell} />}
      {audio && has('articulation') && <div className="stack tight"><h3>سجّل صوتك وقارن</h3><div className="row"><Btn kind={rec.on ? 'bad' : 'quiet'} icon={rec.on ? 'stop' : 'mic'} onClick={rec.on ? rec.stop : () => { setAuto(false); el.current?.pause(); rec.start() }}>{rec.on ? 'أوقف التسجيل' : 'سجّل'}</Btn>{mine && !rec.on && <Btn kind="quiet" icon="play" onClick={() => play(mine)}>صوتي</Btn>}{mine && !rec.on && m?.kind === 'audio' && <Btn kind="quiet" icon="wave" onClick={() => play(m.src, () => play(mine))}>المعلم ثم أنا</Btn>}</div>{rec.on && rec.stream && <Scope stream={rec.stream} />}{!rec.on && <Compare teacher={m?.kind === 'audio' && m.src.startsWith('/api/') ? m.src : undefined} mine={blob} />}<small className="muted">تسجيلك يبقى في جهازك ولا يُرسل.</small></div>}</section>
      <section className="card stack"><h2>كيف تتكوّن؟</h2><Parts cell={cell} />{letter && LETTERS.includes(letter) && <><h3>مخرج حرف {letter}: {letterInfo(letter).place}</h3><Mouth letter={letter} /></>}</section></div>
    {audio && Object.keys(clips).length > 0 && <SoundBox />}
    <section className="stack tight"><h2>بطاقات الدرس</h2><div className="cells">{cells.map((x, k) => <button key={k} type="button" className={'cell' + (k === i ? ' on' : seen.has(k) ? ' seen' : '')} aria-pressed={k === i} onClick={() => { setAuto(false); go(k); scrollTo({ top: 0, behavior: 'smooth' }) }}>{x}</button>)}</div></section>
    <div><Btn kind="big" onClick={() => { setAuto(false); el.current?.pause(); setTest(true); scrollTo(0, 0) }}>اختبر نفسك في الدرس<Icon n="next" /></Btn></div></div>
}

type Q = { kind: 'see' | 'build' | 'hear'; a: string; opts: string[] }
function Test({ c, cells, clips, play, onDone, onClose }: { c: Content; cells: string[]; clips: Record<string, string>; play: (s: string) => void; onDone: () => void; onClose: () => void }) {
  const N = 6, { toast, pop } = useApp(), uniq = [...new Set(cells)], heard = uniq.filter(x => clips[x] && resolveMedia(clips[x])?.kind === 'audio')
  const [qs] = useState<Q[]>(() => Array.from({ length: N }, (_, i) => {
    const kinds: Q['kind'][] = ['see', 'build', ...(heard.length ? ['hear' as const] : [])], kind = kinds[i % kinds.length], a = shuffle(kind === 'hear' ? heard : uniq)[0]
    // الأقرب شبهًا أولًا، ليكون التمييز حقيقيًا
    const near = (x: string) => +(compose(x)[0]?.letter === compose(a)[0]?.letter)
    return { kind, a, opts: shuffle([a, ...shuffle(uniq.filter(x => x !== a)).sort((x, y) => near(y) - near(x)).slice(0, 3)]) }
  })), [n, setN] = useState(0), [show, setShow] = useState(true), q = qs[n], h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus() }, [n])
  const pick = (x: string) => { if (x !== q.a) { setShow(true); return toast(q.kind === 'hear' ? 'ليست هذه. استمع مرة أخرى.' : 'ليست هذه. انظر مرة أخرى.', true) } pop(); if (n + 1 === N) onDone(); else { setN(n + 1); setShow(true) } }
  return <section className={'card stack' + (uthmani(c.data) ? ' qf' : '')}><div className="row between"><h2 ref={h} tabIndex={-1}>{q.kind === 'see' ? (show ? 'انظر إلى البطاقة وتذكرها' : 'أي بطاقة رأيت؟') : q.kind === 'build' ? 'ركّب الأجزاء: ما البطاقة؟' : 'استمع: ما البطاقة؟'}</h2><Btn kind="quiet sm" onClick={onClose}>رجوع إلى {c.title}</Btn></div>
    <div className="steps" role="img" aria-label={`السؤال ${n + 1} من ${N}`}>{qs.map((_, i) => <i key={i} className={i <= n ? 'on' : ''} />)}</div>
    {q.kind === 'see' && show && <><div className="flash">{q.a}</div><Btn kind="big" onClick={() => setShow(false)}>أخفِ البطاقة</Btn></>}
    {q.kind === 'build' && <div className="build">{compose(q.a).map((p, i) => <span key={i}><b>{p.letter}</b>{p.marks.map(m => <b key={m} style={{ color: COLOR[m] }}>+ <span aria-label={HARAKAT[m].name}>{'ـ' + HARAKAT[m].mark}</span></b>)}</span>)}</div>}
    {q.kind === 'hear' && <Btn kind="big" icon="speaker" onClick={() => play(clips[q.a])}>استمع</Btn>}
    {(q.kind !== 'see' || !show) && <div className="cells">{q.opts.map(x => <button key={x} type="button" className="cell" onClick={() => pick(x)}>{x}</button>)}</div>}</section>
}

export function Noorani() {
  const { log } = useApp(), q = useLoad<Content[]>('/content/noorani'), prog = useLoad<{ lesson: string[] }>('/progress'), [id, setId] = useState(0), c = q.data?.find(x => x.id === id), done = (x: Content) => !!prog.data?.lesson.includes(String(x.id)), next = q.data?.find(x => !done(x))
  if (c) return <Lesson key={c.id} c={c} onClose={() => { setId(0); scrollTo(0, 0) }} onDone={async () => { await log('lesson', c.id); prog.load(); setId(0); scrollTo(0, 0) }} />
  return <div className="stack"><Head title="القاعدة النورانية" help="من الحرف إلى الكلمة. في كل بطاقة ترى الحرف وحركته ومخرجه وإيقاعه." /><Wait q={q}>{q.data?.length ? <ol className="path">{q.data.map((x, i) => { const d = done(x), nx = prog.data && x === next, cl = Object.keys(clipsOf(x)).length; return <li key={x.id}><button type="button" className={'tile' + (nx ? ' nextup' : '')} onClick={() => { setId(x.id); scrollTo(0, 0) }}><span className={'mark' + (d ? ' done' : '')} style={{ margin: 0 }}>{d ? <Icon n="check" size={18} /> : i + 1}</span><span className="grow"><strong>{x.title}</strong><br /><span className="muted small">{x.data.split(/\s+/).filter(Boolean).length} بطاقة{cl ? '، وفيها صوت المعلم' : ''}</span></span>{d ? <span className="chip ok">أنهيته</span> : nx ? <span className="chip gold">درسك التالي</span> : null}<span className={'peek' + (uthmani(x.data) ? ' qw' : '')} aria-hidden>{x.data.split(/\s+/).slice(0, 3).join('  ')}</span></button></li> })}</ol> : <Empty title="لا توجد دروس بعد" text="ستظهر هنا حين تنشرها الإدارة." />}</Wait></div>
}
