import { useEffect, useRef, useState } from 'react'
import { capture, refused } from '../capture'
import { Link, useSearchParams } from 'react-router-dom'
import { LETTERS } from '../../shared/config'
import { ALL_SURAHS, Btn, Check, Chips, type Content, Empty, Fold, Head, Icon, Modal, type Surah, Video, Wait, ar, count, shuffle, surahName, useApp, useLoad, useSurahs } from '../core'
import { Scope, SoundBox, snd, sound } from '../sound'
import { useDict } from './Dict'
import { RULES, type Rule, tajweed } from '../../shared/tajweed'
import { Mouth, ZONES, type Zone, letterInfo } from '../letters'

type Prog = Record<'ayah' | 'letter' | 'lesson' | 'sign' | 'reviewToday' | 'readToday', string[]>
const pad = (n: number) => String(n).padStart(3, '0')

export function SurahPick({ list, value, onChange }: { list: Surah[]; value: number; onChange: (n: number) => void }) {
  return <label className="field grow"><span className="sr">السورة</span><select value={value} onChange={e => onChange(+e.target.value)}>{list.map(s => <option key={s.id} value={s.id}>{s.name} — {count(s.ayahs.length, 'آية', 'آيتان', 'آيات', 'آية')}</option>)}</select></label>
}
export function useSurah() {
  const list = useSurahs(), [q, setQ] = useSearchParams(), s = list.find(x => x.id === +(q.get('s') ?? '')) ?? list[0]
  return { list, s, set: (id: number) => setQ({ s: String(id) }) }
}
/** مشغّل واحد للصفحة: آية أو السورة متتابعة */
function usePlayer(s: Surah) {
  const { settings, toast, has } = useApp(), a = useRef<HTMLAudioElement | null>(null), wait = useRef(0), [cur, setCur] = useState(0), [slow, setSlow] = useState(true)
  const stop = () => { clearTimeout(wait.current); a.current?.pause(); a.current = null; setCur(0) }
  const play = (n: number, chain = false, plain = false) => {
    clearTimeout(wait.current); a.current?.pause(); const tuned = has('clarity'), el = sound(settings[slow ? 'reciter_teach' : 'reciter_murattal'] + pad(s.id) + pad(n) + '.mp3', tuned, plain); a.current = el; setCur(n); let left = tuned ? snd().repeat - 1 : 0
    const fail = () => { if (a.current !== el) return; if (tuned && !plain) return play(n, chain, true); stop(); toast('تعذّر تشغيل التلاوة. تأكد من الإنترنت ثم حاول مرة أخرى.', true) }
    el.onended = () => { if (a.current !== el) return; if (left-- > 0) wait.current = window.setTimeout(() => el.play().catch(() => stop()), 700); else chain && n < s.ayahs.length ? play(n + 1, true, plain) : stop() }; el.onerror = fail; el.play().catch(e => e.name !== 'AbortError' && fail())
  }
  useEffect(() => stop, [s.id]) // eslint-disable-line
  return { cur, play, stop, slow, setSlow: (v: boolean) => { stop(); setSlow(v) } }
}

/** أحكام الآية: الكلمة واسم حكمها، والمس لتعرف كيف تُنطق */
function Rules({ text, open }: { text: string; open: (k: Rule) => void }) {
  const l = tajweed(text); if (!l.length) return null
  return <ul className="tj">{l.map((h, i) => <li key={i}><button type="button" className={'t-' + RULES[h.k][2]} onClick={() => open(h.k)}><span className="qw">{h.w}</span><small>{RULES[h.k][0]}</small></button></li>)}</ul>
}
const Num = ({ n, done }: { n: number; done?: boolean }) => <span className={'anum' + (done ? ' done' : '')} role="img" aria-label={`الآية ${n}${done ? '، أتقنتها' : ''}`}>{ar(n)}</span>
export function Tilawah() {
  const [rules, setRules] = useState(() => localStorage.getItem('tj-rules') === '1'), [rule, setRule] = useState<Rule>(), [opts, setOpts] = useState(false)
  const { has, log } = useApp(), { list, s, set } = useSurah(), pl = usePlayer(s), prog = useLoad<Prog>('/progress'), meaning = useLoad<Content[]>('/content/meaning'), sign = useLoad<Content[]>(has('sign') ? '/content/sign' : null), dict = useDict(has('sign'))
  const audio = has('audio'), read = prog.data?.readToday.includes(String(s.id)), mean = meaning.data?.filter(m => +m.ref === s.id) ?? [], sg = sign.data?.filter(m => +m.ref === s.id) ?? []
  useEffect(() => { document.querySelector('.playing')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [pl.cur])
  const opt = (k: boolean) => { setRules(k); localStorage.setItem('tj-rules', k ? '1' : '0') }
  return <div className="stack"><Head title="التلاوة" help={audio ? 'اقرأ بعينك واستمع. المس المثلث بجانب الآية لتسمعها وحدها. ومن الخيارات تظهر أحكام التجويد وسرعة التلاوة.' : 'اقرأ السورة، ثم المس «أتممت القراءة». ومن الخيارات تظهر أحكام التجويد.'} />
    <div className="row nowrap"><SurahPick list={list} value={s.id} onChange={set} /><Btn kind="quiet" icon="sliders" onClick={() => setOpts(true)}>خيارات</Btn></div>
    {audio && <Btn kind="big full" icon={pl.cur ? 'pause' : 'play'} onClick={() => pl.cur ? pl.stop() : pl.play(1, true)}>{pl.cur ? 'أوقف' : 'استمع للسورة'}</Btn>}
    {sg.map(v => <section className="card stack" key={v.id}><h2>{v.title}</h2><Video url={v.url} title={v.title} captions={v.captions} /></section>)}
    <article className="card" aria-label={`سورة ${s.name}`}>{dict.any && <p className="muted small">المس الكلمة التي تحتها خط لترى إشارتها.</p>}
      <ol>{s.ayahs.map((t, i) => { const on = pl.cur === i + 1; return <li key={i} className={'ayah' + (on ? ' playing' : '')}><div><p className="quran" data-quran>{dict.text(t)}{'\u00a0'}<Num n={i + 1} /></p>{rules && <Rules text={t} open={setRule} />}{on && has('clarity') && <Scope />}</div>
        {audio && <button type="button" className="round1" aria-label={`${on ? 'أوقف' : 'استمع إلى'} الآية ${i + 1}`} onClick={() => on ? pl.stop() : pl.play(i + 1)}><Icon n={on ? 'pause' : 'play'} size={20} /></button>}</li> })}</ol></article>
    <div className="duo"><Btn kind="big" icon="check" disabled={read} onClick={async () => { if (await log('read', s.id)) prog.load() }}>{read ? 'قرأتها اليوم' : 'أتممت القراءة'}</Btn><Link className="btn big quiet" to={`/hifz?s=${s.id}`}><Icon n="hifz" />احفظها</Link></div>
    {opts && <Modal title="خيارات التلاوة" onClose={() => setOpts(false)}><div><Check label="أحكام التجويد" hint="تظهر تحت كل آية. وهي من علامات المصحف برواية حفص، ومعلمك هو المرجع." checked={rules} onChange={opt} />{audio && <Check label="تلاوة تعليمية بطيئة" checked={pl.slow} onChange={pl.setSlow} />}</div>{audio && <SoundBox />}</Modal>}
    {mean.length > 0 && <Fold title="معنى السورة" icon="enrich">{mean.map(m => <div key={m.id} className="stack tight"><h3>{m.title}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{m.body}</p>{m.url && <Video url={m.url} title={m.title} captions={m.captions} />}</div>)}</Fold>}
    {dict.sheet}{rule && <Modal title={RULES[rule][0]} onClose={() => setRule(undefined)}><p style={{ fontSize: '1.15rem' }}>{RULES[rule][1]}</p><h3>في هذه السورة</h3><p className="row">{[...new Set(s.ayahs.flatMap(a => tajweed(a).filter(h => h.k === rule).map(h => h.w)))].slice(0, 12).map(w => <span key={w} className="chip qw" style={{ fontSize: '1.4rem' }}>{w}</span>)}</p></Modal>}</div>
}

function AyahTrainer({ s, n, onDone, onClose, play }: { s: Surah; n: number; onDone: () => void; onClose: () => void; play?: () => void }) {
  const text = s.ayahs[n - 1], words = text.split(' '), { toast, pop } = useApp()
  const [stage, setStage] = useState<'look' | 'gap' | 'order'>('look')
  const [gap, setGap] = useState(() => ({ i: 0, opts: [] as string[] })), [wrong, setWrong] = useState<string[]>([]), [pool, setPool] = useState<{ w: string; id: number }[]>([]), [put, setPut] = useState<string[]>([])
  const h = useRef<HTMLHeadingElement>(null); useEffect(() => { h.current?.focus() }, [stage, n])
  const startGap = () => { const i = Math.floor(Math.random() * words.length), others = shuffle([...new Set([...s.ayahs.flatMap(a => a.split(' ')), ...ALL_SURAHS[0].ayahs.flatMap(a => a.split(' '))])].filter(w => w !== words[i])).slice(0, 3); setGap({ i, opts: shuffle([words[i], ...others]) }); setWrong([]); setStage('gap') }
  const startOrder = () => { if (words.length < 3) return onDone(); setPool(shuffle(words.map((w, id) => ({ w, id })))); setPut([]); setWrong([]); setStage('order') }
  return <section className="card stack"><div className="row between"><h2 ref={h} tabIndex={-1}>الآية {n}: {stage === 'look' ? 'انظر وكرّر' : stage === 'gap' ? 'اختر الكلمة الناقصة' : 'رتّب كلمات الآية'}</h2><Btn kind="quiet sm" onClick={onClose}>كل الآيات</Btn></div>
    <div className="steps" aria-hidden>{['look', 'gap', 'order'].map((x, i, a) => <i key={x} className={i <= a.indexOf(stage) ? 'on' : ''} />)}</div>
    {stage === 'look' && <><p className="quran" data-quran style={{ textAlign: 'center' }}>{text}</p><div className="row" style={{ justifyContent: 'center' }}>{play && <Btn kind="quiet" icon="play" onClick={play}>استمع</Btn>}<Btn kind="big" onClick={startGap}>اختبر نفسك<Icon n="next" /></Btn></div></>}
    {stage === 'gap' && <><p className="quran" data-quran style={{ textAlign: 'center' }}>{words.map((w, i) => i === gap.i ? <span key={i}><span className="gap" role="img" aria-label="كلمة ناقصة">ــــ</span> </span> : w + ' ')}</p>
      <div className="words">{gap.opts.map(w => <button key={w} type="button" className={'word' + (wrong.includes(w) ? ' no' : '')} disabled={wrong.includes(w)} onClick={() => { if (w === words[gap.i]) { pop(); startOrder() } else { setWrong([...wrong, w]); toast('ليست هذه الكلمة. جرّب غيرها.', true) } }}>{w}</button>)}</div></>}
    {stage === 'order' && <><div className="target quran" aria-label="الآية كما رتبتها" aria-live="polite">{put.join(' ')}</div>
      <div className="words">{pool.map(p => <button key={p.id} type="button" className="word" onClick={() => { if (p.w !== words[put.length]) return toast('ليست الكلمة التالية. جرّب غيرها.', true); const nx = [...put, p.w]; setPut(nx); setPool(pool.filter(x => x.id !== p.id)); if (nx.length === words.length) { pop(); onDone() } }}>{p.w}</button>)}</div></>}
  </section>
}
export function Hifz() {
  const { has, log, me } = useApp(), { list, s, set } = useSurah(), pl = usePlayer(s), prog = useLoad<Prog>('/progress'), [n, setN] = useState(0), [mode, setMode] = useState(() => location.search.includes('m=review') ? 'review' : 'learn'), [seen, setSeen] = useState<number[]>([]), review = mode === 'review'
  const done = (i: number) => !!prog.data?.ayah.includes(`${s.id}:${i}`), rev = (i: number) => prog.data?.reviewToday.includes(`${s.id}:${i}`), total = s.ayahs.filter((_, i) => done(i + 1)).length, next = s.ayahs.findIndex((_, i) => !done(i + 1)) + 1, start = (k: number) => { pl.stop(); setN(k); scrollTo(0, 0) }
  useEffect(() => { setN(0); setSeen([]) }, [s.id])
  if (n > 0) return <div className="stack"><Head title={`سورة ${s.name}`} /><AyahTrainer key={n} s={s} n={n} onClose={() => { setN(0); pl.stop() }} play={has('audio') ? () => pl.play(n) : undefined} onDone={async () => { await log('ayah', `${s.id}:${n}`); prog.load(); setN(n < s.ayahs.length ? n + 1 : 0); scrollTo(0, 0) }} /></div>
  return <div className="stack"><Head title="الحفظ" help="احفظ: انظر إلى الآية، ثم اختبر نفسك بالكلمة الناقصة وترتيب الكلمات. راجع: تذكّر الآية وهي مخفية، ثم أظهرها. كل شيء باللمس." />
    <SurahPick list={list} value={s.id} onChange={set} />
    <Chips label="ماذا تريد؟" list={[['learn', 'احفظ'], ['review', 'راجع']]} value={mode} onChange={m => { setMode(m); setSeen([]) }} />
    <Wait q={prog}><div className="row nowrap"><div className="bar grow" aria-hidden><i style={{ width: `${total / s.ayahs.length * 100}%` }} /></div><span className="num">أتقنت {total} من {s.ayahs.length}</span></div>
      {!review && (next ? <Btn kind="big full" onClick={() => start(next)}>{total ? 'احفظ الآية التالية' : 'ابدأ الحفظ'}<Icon n="next" /></Btn> : me.modules.includes('recite') && <Link className="btn big full" to={`/recite?s=${s.id}`}><Icon n="recite" />سمّعها لمعلمك</Link>)}
      <article className="card" aria-label={`سورة ${s.name}`}><ol>{s.ayahs.map((t, i) => { const k = i + 1, h = review && !seen.includes(k) && !rev(k); return <li key={k} className="ayah"><div><p className={'quran' + (h ? ' hid' : '')} aria-hidden={h} data-quran>{t}{'\u00a0'}<Num n={k} done={done(k)} /></p></div>
        {!review ? !done(k) && k !== next && <Btn kind="quiet sm" aria-label={`احفظ الآية ${k}`} onClick={() => start(k)}>احفظها</Btn> : h ? <Btn kind="quiet sm" aria-label={`أظهر الآية ${k}`} onClick={() => setSeen([...seen, k])}>أظهرها</Btn> : <Btn kind={rev(k) ? 'quiet sm' : 'sm'} disabled={rev(k)} aria-label={`سجّل مراجعة الآية ${k}`} onClick={async () => { if (await log('review', `${s.id}:${k}`)) prog.load() }}>{rev(k) ? 'تمت' : 'راجعتها'}</Btn>}</li> })}</ol></article></Wait>
  </div>
}

export function Mirror() {
  const v = useRef<HTMLVideoElement>(null), st = useRef<MediaStream | null>(null), [on, setOn] = useState(false), { toast } = useApp()
  const off = () => { st.current?.getTracks().forEach(t => t.stop()); st.current = null; setOn(false) }
  const live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; st.current?.getTracks().forEach(t => t.stop()) } }, [])
  const start = async () => { try { const s = await capture({ video: { facingMode: 'user' } }); if (!live.current) return s.getTracks().forEach(t => t.stop()); st.current = s; setOn(true); v.current!.srcObject = s } catch (e) { toast(refused(e, 'الكاميرا'), true) } }
  return <div className="stack tight"><video ref={v} className="video" autoPlay playsInline muted hidden={!on} style={{ transform: 'scaleX(-1)' }} aria-label="صورتك في المرآة" /><Btn kind="quiet" icon="camera" onClick={on ? off : start}>{on ? 'أغلق المرآة' : 'افتح المرآة وقارن فمك بالرسم'}</Btn><small className="muted">الصورة تبقى في جهازك. لا تُسجَّل ولا تُرسل.</small></div>
}
export function Makhraj() {
  const { log, toast } = useApp(), prog = useLoad<Prog>('/progress'), vids = useLoad<Content[]>('/content/makhraj'), [l, setL] = useState('ب'), [quiz, setQuiz] = useState<string[] | null>(null), info = letterInfo(l), ref = useRef<HTMLDivElement>(null)
  const pick = (x: string) => { setL(x); setQuiz(null); ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }
  const start = () => { const all = [...new Set(LETTERS.map(x => letterInfo(x).place))].filter(p => p !== info.place); setQuiz(shuffle([info.place, ...shuffle(all).slice(0, 2)])) }
  return <div className="stack"><Head title="مخارج الحروف" help="اختر حرفًا، وانظر أين يخرج، ثم جرّبه أمام المرآة." />
    <div className="grid2" ref={ref}><section className="card stack"><div className="row between"><h2 style={{ fontSize: '2.6rem', lineHeight: 1.3 }}>{l}</h2><span className="chip" style={{ color: `var(--${info.zone})` }}>{ZONES[info.zone]}</span></div><Mouth letter={l} /></section>
      <section className="card stack">{quiz ? <><h2>من أين يخرج حرف {l}؟</h2>{quiz.map(p => <Btn key={p} kind="quiet full" onClick={async () => { if (p !== info.place) return toast('راجع الرسم ثم حاول مرة أخرى.', true); await log('letter', l); prog.load(); setQuiz(null); toast('إجابة صحيحة') }}>{p}</Btn>)}</> : <>
        <div><h3>المخرج</h3><p>{info.place}</p></div><div><h3>ماذا ترى؟</h3><p>{info.look}</p></div>{info.sifa && <div><h3>النفَس</h3><p>{info.sifa}</p></div>}<Mirror />
        <Btn onClick={start}>{prog.data?.letter.includes(l) ? 'أعد اختبار المخرج' : 'اختبر معرفتك بالمخرج'}</Btn><small className="muted">الاختبار يقيس معرفة المخرج. أما نطقك فيقيّمه معلمك.</small></>}</section></div>
    {vids.data?.filter(v => v.ref === l).map(v => <section key={v.id} className="card stack"><h2>{v.title}</h2><Video url={v.url} title={v.title} captions={v.captions} /></section>)}
    {(Object.keys(ZONES) as Zone[]).map(z => <section key={z} className="stack tight" style={{ ['--z' as any]: `var(--${z})` }}><h2>{ZONES[z]}</h2><div className="letters">{LETTERS.filter(x => letterInfo(x).zone === z).map(x => { const d = prog.data?.letter.includes(x); return <button key={x} type="button" className={'letter' + (x === l ? ' on' : '')} aria-pressed={x === l} aria-label={`حرف ${x}${d ? '، أتقنت مخرجه' : ''}`} onClick={() => pick(x)}>{d && <Icon n="check" size={16} />}{x}</button> })}</div></section>)}
  </div>
}

export function Sign() {
  const { log } = useApp(), q = useLoad<Content[]>('/content/sign'), prog = useLoad<Prog>('/progress')
  return <div className="stack"><Head title="التفسير بالإشارة" help="شاهد المقطع، ثم سجّل أنك فهمته." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(v => { const d = prog.data?.sign.includes(String(v.id)); return <article className="card stack" key={v.id}><Video url={v.url} title={v.title} captions={v.captions} /><div><h2>{v.title}</h2>{v.ref && <p className="muted">سورة {surahName(v.ref)}</p>}</div>{v.body && <p style={{ whiteSpace: 'pre-wrap' }}>{v.body}</p>}<div className="row"><Btn icon="check" disabled={d} onClick={async () => { if (await log('sign', v.id)) prog.load() }}>{d ? 'شاهدته' : 'شاهدته وفهمته'}</Btn>{v.ref && <Link className="btn quiet" to={`/tilawah?s=${v.ref}`}>اقرأ السورة</Link>}</div></article> })}</div> : <Empty icon="sign" title="لا توجد مقاطع إشارة بعد" text="ستظهر هنا المقاطع التي تعتمدها الإدارة. يمكنك الآن القراءة والحفظ."><Link className="btn" to="/tilawah">اذهب إلى التلاوة</Link></Empty>}</Wait></div>
}
export function Enrich() {
  const q = useLoad<Content[]>('/content/enrich')
  return <div className="stack"><Head title="الإثراء اللغوي" help="نصوص ومقاطع يضيفها معلمك." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(v => <article className="card stack" key={v.id}><h2>{v.title}</h2>{v.url && <Video url={v.url} title={v.title} captions={v.captions} />}{v.body && <p style={{ whiteSpace: 'pre-wrap' }}>{v.body}</p>}</article>)}</div> : <Empty title="لا توجد مواد بعد" text="ستظهر هنا حين ينشرها معلمك." />}</Wait></div>
}
