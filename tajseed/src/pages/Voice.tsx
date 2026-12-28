import { useEffect, useRef, useState } from 'react'
import { baseLetter, compose, voweled } from '../../shared/compose'
import { LETTERS } from '../../shared/config'
import { resolveMedia } from '../../shared/embed'
import { ALL_SURAHS, Btn, Fold, type Content, type Gain, Head, Icon, api, ar, useAct, useApp, useLoad, useRecorder } from '../core'
import { Mouth, letterInfo } from '../letters'
import { Compare, Scope, SoundBox, sound, useMeter } from '../sound'
import { Mirror } from './Learn'
import { Parts, Rhythm, clipsOf } from './Noorani'

const LEVEL: Record<number, [string, string, string]> = { 1: ['سهل', 'ok', 'check'], 2: ['يحتاج تدريبًا', 'gold', 'repeat'], 3: ['صعب', 'bad', 'alert'] }
const VOICED = LETTERS.filter(l => l !== 'ا')

/** الساكن أولًا، فهو أوضح طريق لمعرفة المخرج، ثم الحركات، ثم المد، ثم كلمات من المصحف */
function ladder(l: string) {
  const a = l === 'ء' ? 'أ' : l, i = l === 'ء' ? 'إ' : l
  const words: { w: string; s: number; n: number; name: string }[] = []
  const all = ALL_SURAHS.flatMap(s => s.ayahs.flatMap((t, k) => t.split(' ').map(w => ({ w: w.replace(/[\u06D6-\u06DC\u06DE\u06E9]/g, ''), s: s.id, n: k + 1, name: s.name }))))
  const first = (w: string) => baseLetter(compose(w)[0]?.letter ?? '') === l && compose(w)[0]?.letter !== 'ٱ'
  for (const x of [...all.filter(x => first(x.w)), ...all.filter(x => compose(x.w).some(p => p.letter !== 'ٱ' && baseLetter(p.letter) === l))]) { const c = compose(x.w); if (c.length >= 2 && c.length <= 5 && voweled(c) && !words.some(y => y.w === x.w)) words.push(x); if (words.length === 3) break }
  return [
    { t: 'الحرف ساكنًا', h: 'قف على الحرف وأحسّ أين يخرج.', items: [`أَ${l}ْ`].map(w => ({ w })) },
    { t: 'مع الحركات', h: 'غيّر شكل شفتيك مع كل حركة.', items: [a + 'َ', i + 'ِ', a + 'ُ'].map(w => ({ w })) },
    { t: 'مع المد', h: 'أطل الصوت، وانظر إلى طوله.', items: [l === 'ء' ? 'آ' : l + 'َا', i + 'ِي', a + 'ُو'].map(w => ({ w })) },
    { t: 'في كلمة من القرآن', h: 'اقرأ الكلمة، ثم اسمع آيتها من القارئ.', items: words }] as { t: string; h: string; items: { w: string; s?: number; n?: number; name?: string }[] }[]
}

function Practice({ l, level, clips, onClose }: { l: string; level?: number; clips: Record<string, string>; onClose: (next?: string) => void }) {
  const { settings, has, toast, gain } = useApp(), act = useAct(), [steps] = useState(() => ladder(l)), flat = steps.flatMap((s, k) => s.items.map(x => ({ ...x, k }))), [i, setI] = useState(0), it = flat[i], st = steps[it.k], [mine, setMine] = useState<Blob>(), [rated, setRated] = useState(0), a = useRef<HTMLAudioElement | null>(null)
  const m = clips[it.w] ? resolveMedia(clips[it.w]) : null, clip = m?.kind === 'audio' && has('audio') ? m.src : undefined, info = letterInfo(l), uth = !!it.s
  const stop = () => { a.current?.pause(); a.current = null }, rec = useRecorder(setMine, { max: 12 })
  useEffect(() => stop, []); useEffect(() => { setMine(undefined); stop() }, [i])
  const play = (src: string, end?: () => void, plain = false) => { stop(); const el = sound(src, has('clarity'), plain); a.current = el; el.onended = () => { if (a.current === el) end?.() }; const bad = () => { if (a.current !== el) return; if (has('clarity') && !plain) return play(src, end, true); a.current = null; toast('تعذّر تشغيل الصوت.', true) }; el.onerror = bad; el.play().catch(e => e.name !== 'AbortError' && bad()) }
  const url = useRef(''); useEffect(() => { url.current = mine ? URL.createObjectURL(mine) : ''; const u = url.current; return () => { if (u) URL.revokeObjectURL(u) } }, [mine])
  const rate = (n: number) => act.run(async () => { gain(await api<Gain>('/voice', 'POST', { letter: l, level: n })); setRated(n) })
  const pad = (n: number) => String(n).padStart(3, '0')
  return <div className="stack"><div className="row between"><h1>حرف {l}</h1><Btn kind="quiet sm" onClick={() => onClose()}>كل الحروف</Btn></div>
    <div className="steps" role="img" aria-label={`البطاقة ${i + 1} من ${flat.length}`}>{flat.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
    <div className="grid2"><section className="card stack"><div><h2>{st.t}</h2><p className="muted">{st.h}</p></div>
      <div className={'bigcell' + (uth ? ' qw' : '')} aria-live="polite">{it.w}</div>
      <div className="row between pager"><Btn kind="quiet" disabled={i === 0 || rec.on} onClick={() => setI(i - 1)}><Icon n="back" />السابقة</Btn><span className="num muted">{i + 1} من {flat.length}</span><Btn disabled={i === flat.length - 1 || rec.on} onClick={() => setI(i + 1)}>التالية<Icon n="next" /></Btn></div>
      {(clip || (it.s && has('audio'))) && <div className="row">{clip && <Btn kind="quiet" icon="play" onClick={() => play(clip)}>اسمع المعلم</Btn>}{it.s && has('audio') && <Btn kind="quiet" icon="play" onClick={() => play(settings.reciter_teach + pad(it.s!) + pad(it.n!) + '.mp3')}>اسمع آيتها: {it.name} {it.n}</Btn>}</div>}
      {rec.on && rec.stream && <Scope stream={rec.stream} />}
      <div className="row"><Btn kind={rec.on ? 'bad big' : 'big'} icon={rec.on ? 'stop' : 'mic'} onClick={rec.on ? rec.stop : () => { stop(); rec.start() }}>{rec.on ? 'أوقف' : mine ? 'حاول مرة أخرى' : 'انطق وسجّل'}</Btn>{mine && !rec.on && <Btn kind="quiet" icon="play" onClick={() => play(url.current)}>اسمع نفسك</Btn>}{mine && clip && !rec.on && <Btn kind="quiet" icon="wave" onClick={() => play(clip, () => play(url.current))}>المعلم ثم أنا</Btn>}</div>
      {!rec.on && <Compare teacher={clip} mine={mine} />}<small className="muted">خذ وقتك. لا مؤقّت ولا درجات هنا، وتسجيلك يبقى في جهازك.</small></section>
      <section className="card stack"><h2>أين يخرج؟</h2><p>{info.place}. {info.look}</p><Mouth letter={l} /><Mirror />{voweled(compose(it.w)) && <><h3>إيقاع البطاقة</h3><Rhythm cell={it.w} /></>}{it.k < 3 && <details><summary><strong>كيف تتكوّن البطاقة؟</strong></summary><Parts cell={it.w} /></details>}</section></div>
    <section className="card stack"><div><h2>كيف وجدت حرف {l}؟</h2><p className="muted">رأيك يصل إلى معلمك ليعرف أين يساعدك.</p></div><div className="row">{[1, 2, 3].map(n => <Btn key={n} kind={(rated || level) === n ? 'on' : 'quiet'} aria-pressed={(rated || level) === n} icon={LEVEL[n][2]} disabled={act.busy} onClick={() => rate(n)}>{LEVEL[n][0]}</Btn>)}</div>
      {rated > 0 && <div className="row"><Btn kind="big" onClick={() => onClose(VOICED[(VOICED.indexOf(l) + 1) % VOICED.length])}>الحرف التالي<Icon n="next" /></Btn>{rated > 1 && <Btn kind="quiet" icon="repeat" onClick={() => { setI(0); scrollTo(0, 0) }}>أعد من البداية</Btn>}</div>}</section></div>
}

/** شهيق 4 وزفير 6، خمس مرات */
function Breath() {
  const { has } = useApp(), [t, setT] = useState(-1), on = t >= 0, inn = t % 10 < 4, left = inn ? 4 - t % 10 : 10 - t % 10
  useEffect(() => { if (!on) return; if (t % 10 === 0 || t % 10 === 4) if (has('haptics')) navigator.vibrate?.(t % 10 ? [60, 80, 60] : 120); const k = setTimeout(() => setT(t === 49 ? -1 : t + 1), 1000); return () => clearTimeout(k) }, [t]) // eslint-disable-line
  return <section className="card stack"><div><h2>تهيئة النفَس</h2><p className="muted">تنفّس مع الدائرة خمس مرات قبل القراءة. توقف إن شعرت بدوار.</p></div>
    <div className="breath"><i className={on && inn ? 'in' : on ? 'out' : ''} /><b role="status">{on ? <>{inn ? 'شهيق من الأنف' : 'زفير هادئ'}<br /><span className="num" aria-hidden>{ar(left)}</span></> : 'جاهز؟'}</b></div>
    <Btn kind={on ? 'quiet' : ''} icon={on ? 'stop' : 'play'} onClick={() => setT(on ? -1 : 0)}>{on ? 'أوقف' : 'ابدأ'}</Btn></section>
}
/** أطول صوت متصل. يقيس ضجيج المكان أولًا، ثم يحسب ما فوقه */
function Hold() {
  const { flash } = useApp(), mt = useMeter(), [secs, setSecs] = useState(0), [quiet, setQuiet] = useState(true), [target, setTarget] = useState(3), [best, setBest] = useState(() => { try { return +(localStorage.getItem('tj-hold') ?? 0) } catch { return 0 } }), [res, setRes] = useState(0), s = useRef({ t0: 0, noise: [] as number[], th: 0, from: 0, last: 0 })
  const end = (v: number) => { mt.stop(); setRes(v); if (v > best) { setBest(v); try { localStorage.setItem('tj-hold', String(v)) } catch { /* لا يُحفظ */ } } if (v >= target) flash() }
  const level = (v: number, t: number) => {
    const x = s.current; if (!x.t0) x.t0 = t
    if (t - x.t0 < 900) { x.noise.push(v); return }
    if (!x.th) { x.th = Math.max(.012, Math.max(...x.noise.slice(3), 0) * 2.2); setQuiet(false) }
    if (v > x.th) { if (!x.from) x.from = t; x.last = t; setSecs((t - x.from) / 1000) }
    else if (x.from && t - x.last > 450) { const d = (x.last - x.from) / 1000; if (d < .4) { x.from = 0; setSecs(0) } else end(Math.round(d * 10) / 10) } // نقرة قصيرة ليست صوتًا
  }
  const start = async () => { s.current = { t0: 0, noise: [], th: 0, from: 0, last: 0 }; setSecs(0); setRes(0); setQuiet(true); await mt.start() }
  const shown = mt.stream ? secs : res
  return <section className="card stack"><div><h2>أطل صوتك</h2><p className="muted">خذ نفَسًا، وقل «آآآ» بصوت مريح دون ضغط، وشاهد الوقت يزيد.</p></div>
    <div className="row" role="group" aria-label="الهدف">{[2, 3, 5, 8].map(n => <Btn key={n} kind={target === n ? 'on sm' : 'quiet sm'} aria-pressed={target === n} disabled={!!mt.stream} onClick={() => setTarget(n)}>{n} ثوانٍ</Btn>)}</div>
    <div className="hold"><strong className="num">{shown.toFixed(1)}</strong><span>ثانية</span></div><div className="bar"><i style={{ width: `${Math.min(100, shown / target * 100)}%`, background: shown >= target ? 'var(--ok)' : undefined }} /></div>
    {mt.stream && <Scope stream={mt.stream} onLevel={level} />}
    <p role="status">{mt.stream ? quiet ? 'لحظة هدوء، أقيس صوت المكان…' : secs ? 'استمر…' : 'الآن قل «آآآ»' : res >= target ? 'أحسنت، وصلت إلى هدفك.' : res ? 'محاولة جيدة. ارتح قليلًا ثم أعد.' : best ? `أطول صوت لك: ${best} ثانية` : 'الصوت يُقاس في جهازك ولا يُسجَّل.'}</p>
    <Btn kind={mt.stream ? 'quiet' : ''} icon={mt.stream ? 'stop' : 'mic'} onClick={() => mt.stream ? mt.stop() : start()}>{mt.stream ? 'أوقف' : res ? 'مرة أخرى' : 'ابدأ'}</Btn></section>
}

export function Voice() {
  const q = useLoad<{ letter: string; level: number; day: string }[]>('/voice'), nr = useLoad<Content[]>('/content/noorani'), [l, setL] = useState(''), lv = Object.fromEntries(q.data?.map(x => [x.letter, x.level]) ?? []), hard = VOICED.filter(x => lv[x] > 1), next = [...VOICED.slice(1), 'ء'].find(x => !lv[x]) ?? hard[0] ?? 'ب'
  const clips = Object.assign({}, ...(nr.data?.map(clipsOf) ?? [])), open = (x: string) => { setL(x); scrollTo(0, 0) }
  if (l) return <Practice key={l} l={l} level={lv[l]} clips={clips} onClose={n => { open(n ?? ''); q.load() }} />
  return <div className="stack"><Head title="تدريب الصوت" help="نفَس هادئ، ثم صوت ممدود، ثم حرف في كلمة. تدرّب بالسرعة التي تريحك." />
    <section className="next"><div><h2>{hard.length && lv[next] ? `أعد تدريب حرف ${next}` : `تدرّب على حرف ${next}`}</h2><p>من الحرف وحده إلى كلمة من القرآن.</p></div><Btn kind="big" onClick={() => open(next)}>ابدأ<Icon n="next" /></Btn></section>
    <section className="card stack"><div><h2>اختر حرفًا</h2><p className="muted">اللون والعلامة من تقديرك أنت: {[1, 2, 3].map(n => <span key={n} className={'chip ' + LEVEL[n][1]} style={{ marginInlineEnd: '.4rem' }}><Icon n={LEVEL[n][2]} size={16} />{LEVEL[n][0]}</span>)}</p></div>
      <div className="letters">{VOICED.map(x => <button key={x} type="button" className={'letter v' + (lv[x] ?? 0)} aria-label={`${x}${lv[x] ? '، ' + LEVEL[lv[x]][0] : ''}`} onClick={() => open(x)}>{x}{lv[x] && <Icon n={LEVEL[lv[x]][2]} size={16} />}</button>)}</div></section>
    <Fold title="تمارين النفَس" icon="wave"><div className="grid2"><Breath /><Hold /></div></Fold>
    <p className="notice"><Icon n="alert" /><span>هذه تمارين مساعدة، ولا تغني عن أخصائي النطق. إن تعب صوتك أو آلمك حلقك فتوقف.</span></p></div>
}
