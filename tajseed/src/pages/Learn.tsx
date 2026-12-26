import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LETTERS } from '../../shared/config'
import { ALL_SURAHS, Btn, type Content, Empty, Head, Icon, type Surah, Video, Wait, ar, count, shuffle, surahName, useApp, useLoad, useSurahs } from '../core'
import { Mouth, ZONES, type Zone, letterInfo } from '../letters'

type Prog = Record<'ayah' | 'letter' | 'lesson' | 'sign' | 'reviewToday' | 'readToday', string[]>
const pad = (n: number) => String(n).padStart(3, '0')

function SurahPick({ list, value, onChange }: { list: Surah[]; value: number; onChange: (n: number) => void }) {
  return <label className="field" style={{ maxWidth: '22rem' }}><span>السورة</span><select value={value} onChange={e => onChange(+e.target.value)}>{list.map(s => <option key={s.id} value={s.id}>{s.name} — {count(s.ayahs.length, 'آية', 'آيتان', 'آيات', 'آية')}</option>)}</select></label>
}
function useSurah() {
  const list = useSurahs(), [q, setQ] = useSearchParams(), s = list.find(x => x.id === +(q.get('s') ?? '')) ?? list[0]
  return { list, s, set: (id: number) => setQ({ s: String(id) }) }
}
/** مشغّل واحد للصفحة: آية أو السورة متتابعة */
function usePlayer(s: Surah) {
  const { settings, toast } = useApp(), a = useRef<HTMLAudioElement | null>(null), [cur, setCur] = useState(0), [slow, setSlow] = useState(true)
  const stop = () => { a.current?.pause(); a.current = null; setCur(0) }
  const play = (n: number, chain = false) => {
    a.current?.pause(); const el = new Audio(settings[slow ? 'reciter_teach' : 'reciter_murattal'] + pad(s.id) + pad(n) + '.mp3'); a.current = el; setCur(n)
    const fail = () => { if (a.current === el) { stop(); toast('تعذّر تشغيل التلاوة. تأكد من الإنترنت ثم حاول مرة أخرى.', true) } }
    el.onended = () => { if (a.current === el) chain && n < s.ayahs.length ? play(n + 1, true) : stop() }; el.onerror = fail; el.play().catch(e => e.name !== 'AbortError' && fail())
  }
  useEffect(() => stop, [s.id]) // eslint-disable-line
  return { cur, play, stop, slow, setSlow: (v: boolean) => { stop(); setSlow(v) } }
}

export function Tilawah() {
  const { has, log } = useApp(), { list, s, set } = useSurah(), pl = usePlayer(s), prog = useLoad<Prog>('/progress'), meaning = useLoad<Content[]>('/content/meaning'), sign = useLoad<Content[]>(has('sign') ? '/content/sign' : null)
  const audio = has('audio'), read = prog.data?.readToday.includes(String(s.id)), mean = meaning.data?.filter(m => +m.ref === s.id) ?? [], sg = sign.data?.filter(m => +m.ref === s.id) ?? []
  useEffect(() => { document.querySelector('.playing')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [pl.cur])
  return <div className="stack"><Head title="التلاوة" text={audio ? 'اقرأ بعينك واستمع، والآية المسموعة تُظلَّل لك.' : 'اقرأ السورة آية آية، ثم سجّل قراءتك.'} />
    <div className="card row between"><SurahPick list={list} value={s.id} onChange={set} />
      {audio && <div className="row"><Btn icon={pl.cur ? 'pause' : 'play'} onClick={() => pl.cur ? pl.stop() : pl.play(1, true)}>{pl.cur ? 'أوقف' : 'استمع للسورة'}</Btn><Btn kind={pl.slow ? 'on' : 'quiet'} aria-pressed={pl.slow} icon="slow" onClick={() => pl.setSlow(!pl.slow)}>تلاوة تعليمية</Btn></div>}</div>
    {sg.map(v => <section className="card stack" key={v.id}><h2>{v.title}</h2><Video url={v.url} title={v.title} /></section>)}
    <article className="card"><div className="row between"><h2>سورة {s.name}</h2><span className="chip plain">{s.type}</span></div>
      <ol>{s.ayahs.map((t, i) => <li key={i} className={'ayah' + (pl.cur === i + 1 ? ' playing' : '')}><span className="mark" aria-label={`الآية ${i + 1}`}>{ar(i + 1)}</span><p className="quran" data-quran>{t}</p>
        {audio && <div className="acts"><Btn kind="quiet sm" icon={pl.cur === i + 1 ? 'pause' : 'play'} aria-label={`${pl.cur === i + 1 ? 'أوقف' : 'استمع إلى'} الآية ${i + 1}`} onClick={() => pl.cur === i + 1 ? pl.stop() : pl.play(i + 1)}>{pl.cur === i + 1 ? 'أوقف' : 'استمع'}</Btn></div>}</li>)}</ol></article>
    <div className="row"><Btn kind="big" icon="check" disabled={read} onClick={async () => { if (await log('read', s.id)) prog.load() }}>{read ? 'قرأتها اليوم' : 'أتممت قراءة السورة'}</Btn><Link className="btn quiet" to={`/hifz?s=${s.id}`}><Icon n="hifz" />احفظها</Link></div>
    {mean.length > 0 && <section className="card stack"><h2>معنى السورة</h2>{mean.map(m => <div key={m.id} className="stack tight"><h3>{m.title}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{m.body}</p>{m.url && <Video url={m.url} title={m.title} />}</div>)}</section>}
  </div>
}

function AyahTrainer({ s, n, onDone, onClose, play }: { s: Surah; n: number; onDone: () => void; onClose: () => void; play?: () => void }) {
  const text = s.ayahs[n - 1], words = text.split(' '), { toast } = useApp()
  const [stage, setStage] = useState<'look' | 'gap' | 'order'>('look')
  const [gap, setGap] = useState(() => ({ i: 0, opts: [] as string[] })), [wrong, setWrong] = useState<string[]>([]), [pool, setPool] = useState<{ w: string; id: number }[]>([]), [put, setPut] = useState<string[]>([])
  const h = useRef<HTMLHeadingElement>(null); useEffect(() => { h.current?.focus() }, [stage, n])
  const startGap = () => { const i = Math.floor(Math.random() * words.length), others = shuffle([...new Set([...s.ayahs.flatMap(a => a.split(' ')), ...ALL_SURAHS[0].ayahs.flatMap(a => a.split(' '))])].filter(w => w !== words[i])).slice(0, 3); setGap({ i, opts: shuffle([words[i], ...others]) }); setWrong([]); setStage('gap') }
  const startOrder = () => { if (words.length < 3) return onDone(); setPool(shuffle(words.map((w, id) => ({ w, id })))); setPut([]); setWrong([]); setStage('order') }
  return <section className="card stack"><div className="row between"><h2 ref={h} tabIndex={-1}>الآية {n}: {stage === 'look' ? 'انظر وكرّر' : stage === 'gap' ? 'اختر الكلمة الناقصة' : 'رتّب كلمات الآية'}</h2><Btn kind="quiet sm" onClick={onClose}>كل الآيات</Btn></div>
    <div className="steps" aria-hidden>{['look', 'gap', 'order'].map((x, i, a) => <i key={x} className={i <= a.indexOf(stage) ? 'on' : ''} />)}</div>
    {stage === 'look' && <><p className="quran" data-quran style={{ textAlign: 'center' }}>{text}</p><div className="row" style={{ justifyContent: 'center' }}>{play && <Btn kind="quiet" icon="play" onClick={play}>استمع</Btn>}<Btn kind="big" onClick={startGap}>اختبر نفسك<Icon n="next" /></Btn></div></>}
    {stage === 'gap' && <><p className="quran" data-quran style={{ textAlign: 'center' }}>{words.map((w, i) => i === gap.i ? <span key={i}><span className="gap" role="img" aria-label="كلمة ناقصة">ــــ</span> </span> : w + ' ')}</p>
      <div className="words">{gap.opts.map(w => <button key={w} type="button" className={'word' + (wrong.includes(w) ? ' no' : '')} disabled={wrong.includes(w)} onClick={() => { if (w === words[gap.i]) startOrder(); else { setWrong([...wrong, w]); toast('ليست هذه الكلمة. جرّب غيرها.', true) } }}>{w}</button>)}</div></>}
    {stage === 'order' && <><div className="target quran" aria-label="الآية كما رتبتها" aria-live="polite">{put.join(' ')}</div>
      <div className="words">{pool.map(p => <button key={p.id} type="button" className="word" onClick={() => { if (p.w !== words[put.length]) return toast('ليست الكلمة التالية. جرّب غيرها.', true); const nx = [...put, p.w]; setPut(nx); setPool(pool.filter(x => x.id !== p.id)); if (nx.length === words.length) onDone() }}>{p.w}</button>)}</div></>}
  </section>
}
export function Hifz() {
  const { has, log } = useApp(), { list, s, set } = useSurah(), pl = usePlayer(s), prog = useLoad<Prog>('/progress'), [n, setN] = useState(0), [hide, setHide] = useState(false), [seen, setSeen] = useState<number[]>([])
  const done = (i: number) => prog.data?.ayah.includes(`${s.id}:${i}`), rev = (i: number) => prog.data?.reviewToday.includes(`${s.id}:${i}`), total = s.ayahs.filter((_, i) => done(i + 1)).length
  useEffect(() => { setN(0); setSeen([]) }, [s.id])
  return <div className="stack"><Head title="الحفظ" text="انظر إلى الآية، ثم اختبر نفسك بالكلمة الناقصة وترتيب الكلمات. الاختبار كله باللمس." />
    <div className="card stack"><div className="row between"><SurahPick list={list} value={s.id} onChange={set} /><strong className="num">أتقنت {total} من {s.ayahs.length}</strong></div><div className="bar" role="img" aria-label={`أتقنت ${total} من ${s.ayahs.length}`}><i style={{ width: `${total / s.ayahs.length * 100}%` }} /></div></div>
    {n > 0 ? <AyahTrainer key={n} s={s} n={n} onClose={() => { setN(0); pl.stop() }} play={has('audio') ? () => pl.play(n) : undefined} onDone={async () => { await log('ayah', `${s.id}:${n}`); prog.load(); setN(n < s.ayahs.length ? n + 1 : 0); scrollTo(0, 0) }} /> :
      <Wait q={prog}><article className="card"><div className="row between"><h2>سورة {s.name}</h2><Btn kind={hide ? 'on sm' : 'quiet sm'} icon={hide ? 'eye' : 'eye-off'} aria-pressed={hide} onClick={() => { setHide(!hide); setSeen([]) }}>أخفِ الآيات وتذكّر</Btn></div>
        <ol>{s.ayahs.map((t, i) => { const k = i + 1, h = hide && !seen.includes(k); return <li key={k} className={'ayah' + (pl.cur === k ? ' playing' : '')}><span className={'mark' + (done(k) ? ' done' : '')} aria-label={`الآية ${k}${done(k) ? '، أتقنتها' : ''}`}>{done(k) ? <Icon n="check" size={18} /> : ar(k)}</span><p className={'quran' + (h ? ' hid' : '')} aria-hidden={h} data-quran>{t}</p>
          <div className="acts row">{h && <Btn kind="quiet sm" icon="eye" onClick={() => setSeen([...seen, k])}>أظهرها</Btn>}{has('audio') && <Btn kind="quiet sm" icon={pl.cur === k ? 'pause' : 'play'} aria-label={`استمع إلى الآية ${k}`} onClick={() => pl.cur === k ? pl.stop() : pl.play(k)}>{pl.cur === k ? 'أوقف' : 'استمع'}</Btn>}
            {!done(k) && <Btn kind="sm" aria-label={`احفظ الآية ${k}`} onClick={() => { pl.stop(); setN(k); scrollTo(0, 0) }}>احفظها</Btn>}<Btn kind="quiet sm" icon="repeat" disabled={rev(k)} aria-label={`سجّل مراجعة الآية ${k}`} onClick={async () => { if (await log('review', `${s.id}:${k}`)) prog.load() }}>{rev(k) ? 'راجعتها اليوم' : 'راجعتها'}</Btn></div></li> })}</ol></article></Wait>}
  </div>
}

function Mirror() {
  const v = useRef<HTMLVideoElement>(null), st = useRef<MediaStream | null>(null), [on, setOn] = useState(false), { toast } = useApp()
  const off = () => { st.current?.getTracks().forEach(t => t.stop()); st.current = null; setOn(false) }
  const live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; st.current?.getTracks().forEach(t => t.stop()) } }, [])
  const start = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }); if (!live.current) return s.getTracks().forEach(t => t.stop()); st.current = s; setOn(true); v.current!.srcObject = s } catch { toast('لم تعمل الكاميرا. اسمح بها من إعدادات المتصفح.', true) } }
  return <div className="stack tight"><video ref={v} className="video" autoPlay playsInline muted hidden={!on} style={{ transform: 'scaleX(-1)' }} aria-label="صورتك في المرآة" /><Btn kind="quiet" icon="camera" onClick={on ? off : start}>{on ? 'أغلق المرآة' : 'افتح المرآة وقارن فمك بالرسم'}</Btn><small className="muted">الصورة تبقى في جهازك. لا تُسجَّل ولا تُرسل.</small></div>
}
export function Makhraj() {
  const { log, toast } = useApp(), prog = useLoad<Prog>('/progress'), vids = useLoad<Content[]>('/content/makhraj'), [l, setL] = useState('ب'), [quiz, setQuiz] = useState<string[] | null>(null), info = letterInfo(l), ref = useRef<HTMLDivElement>(null)
  const pick = (x: string) => { setL(x); setQuiz(null); ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }
  const start = () => { const all = [...new Set(LETTERS.map(x => letterInfo(x).place))].filter(p => p !== info.place); setQuiz(shuffle([info.place, ...shuffle(all).slice(0, 2)])) }
  return <div className="stack"><Head title="مخارج الحروف" text="اختر حرفًا، وانظر أين يخرج، ثم جرّبه أمام المرآة." />
    <div className="grid2" ref={ref}><section className="card stack"><div className="row between"><h2 style={{ fontSize: '2.6rem', lineHeight: 1.3 }}>{l}</h2><span className="chip" style={{ color: `var(--${info.zone})` }}>{ZONES[info.zone]}</span></div><Mouth letter={l} /></section>
      <section className="card stack">{quiz ? <><h2>من أين يخرج حرف {l}؟</h2>{quiz.map(p => <Btn key={p} kind="quiet full" onClick={async () => { if (p !== info.place) return toast('راجع الرسم ثم حاول مرة أخرى.', true); await log('letter', l); prog.load(); setQuiz(null); toast('إجابة صحيحة') }}>{p}</Btn>)}</> : <>
        <div><h3>المخرج</h3><p>{info.place}</p></div><div><h3>ماذا ترى؟</h3><p>{info.look}</p></div>{info.sifa && <div><h3>النفَس</h3><p>{info.sifa}</p></div>}<Mirror />
        <Btn onClick={start}>{prog.data?.letter.includes(l) ? 'أعد اختبار المخرج' : 'اختبر معرفتك بالمخرج'}</Btn><small className="muted">الاختبار يقيس معرفة المخرج. أما نطقك فيقيّمه معلمك.</small></>}</section></div>
    {vids.data?.filter(v => v.ref === l).map(v => <section key={v.id} className="card stack"><h2>{v.title}</h2><Video url={v.url} title={v.title} /></section>)}
    {(Object.keys(ZONES) as Zone[]).map(z => <section key={z} className="stack tight" style={{ ['--z' as any]: `var(--${z})` }}><h2>{ZONES[z]}</h2><div className="letters">{LETTERS.filter(x => letterInfo(x).zone === z).map(x => { const d = prog.data?.letter.includes(x); return <button key={x} type="button" className={'letter' + (x === l ? ' on' : '')} aria-pressed={x === l} aria-label={`حرف ${x}${d ? '، أتقنت مخرجه' : ''}`} onClick={() => pick(x)}>{d && <Icon n="check" size={16} />}{x}</button> })}</div></section>)}
  </div>
}

function Lesson({ c, onDone, onClose }: { c: Content; onDone: () => void; onClose: () => void }) {
  const cells = c.data.split(/\s+/).filter(Boolean), { toast } = useApp(), [q, setQ] = useState(-1), [ask, setAsk] = useState({ a: '', opts: [] as string[] }), [show, setShow] = useState(true), N = 5
  const next = (i: number) => { if (i >= N) return onDone(); const a = shuffle(cells)[0]; setAsk({ a, opts: shuffle([a, ...shuffle(cells.filter(x => x !== a)).slice(0, 3)]) }); setQ(i); setShow(true) }
  return <section className="card stack"><div className="row between"><h2>{c.title}</h2><Btn kind="quiet sm" onClick={onClose}>كل الدروس</Btn></div>
    {q < 0 ? <><p>{c.body}</p><div className="cells" lang="ar">{cells.map((x, i) => <div className="cell" key={i}>{x}</div>)}</div>{c.url && <Video url={c.url} title={c.title} />}<Btn kind="big" onClick={() => next(0)}>ابدأ التدريب<Icon n="next" /></Btn></> : <>
      <div className="steps" role="img" aria-label={`السؤال ${q + 1} من ${N}`}>{Array.from({ length: N }, (_, i) => <i key={i} className={i <= q ? 'on' : ''} />)}</div>
      {show ? <><p>انظر جيدًا، ثم أخفِ البطاقة واخترها من بين البطاقات.</p><div className="flash">{ask.a}</div><Btn onClick={() => setShow(false)}>أخفِ البطاقة</Btn></> : <><p>أي بطاقة رأيت؟</p><div className="cells">{ask.opts.map(x => <button key={x} type="button" className="word" style={{ fontFamily: 'inherit', fontSize: '2.2rem' }} onClick={() => x === ask.a ? next(q + 1) : (toast('ليست هذه. انظر إليها مرة أخرى.', true), setShow(true))}>{x}</button>)}</div></>}</>}
  </section>
}
export function Noorani() {
  const { log } = useApp(), q = useLoad<Content[]>('/content/noorani'), prog = useLoad<Prog>('/progress'), [id, setId] = useState(0), c = q.data?.find(x => x.id === id)
  return <div className="stack"><Head title="القاعدة النورانية" text="خطوات من الحرف إلى الكلمة: انظر، ثم تذكّر، ثم اختر." />
    {c ? <Lesson key={c.id} c={c} onClose={() => setId(0)} onDone={async () => { await log('lesson', c.id); prog.load(); setId(0); scrollTo(0, 0) }} /> : <Wait q={q}>{q.data?.length ? <ol className="grid3">{q.data.map(x => { const d = prog.data?.lesson.includes(String(x.id)); return <li key={x.id}><button type="button" className="tile" style={{ width: '100%', textAlign: 'start', cursor: 'pointer' }} onClick={() => { setId(x.id); scrollTo(0, 0) }}><span className="ico" style={{ fontSize: '1.4rem', fontWeight: 600 }}>{x.data.split(/\s+/)[0]}</span><span className="grow"><strong>{x.title}</strong><br /><span className={d ? 'chip ok' : 'muted small'}>{d ? 'أنهيته' : 'لم تبدأه'}</span></span></button></li> })}</ol> : <Empty title="لا توجد دروس بعد" text="ستظهر هنا حين تنشرها الإدارة." />}</Wait>}</div>
}
export function Sign() {
  const { log } = useApp(), q = useLoad<Content[]>('/content/sign'), prog = useLoad<Prog>('/progress')
  return <div className="stack"><Head title="التفسير بالإشارة" text="شاهد المقطع، ثم سجّل أنك فهمته." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(v => { const d = prog.data?.sign.includes(String(v.id)); return <article className="card stack" key={v.id}><Video url={v.url} title={v.title} /><div><h2>{v.title}</h2>{v.ref && <p className="muted">سورة {surahName(v.ref)}</p>}</div>{v.body && <p style={{ whiteSpace: 'pre-wrap' }}>{v.body}</p>}<div className="row"><Btn icon="check" disabled={d} onClick={async () => { if (await log('sign', v.id)) prog.load() }}>{d ? 'شاهدته' : 'شاهدته وفهمته'}</Btn>{v.ref && <Link className="btn quiet" to={`/tilawah?s=${v.ref}`}>اقرأ السورة</Link>}</div></article> })}</div> : <Empty icon="sign" title="لا توجد مقاطع إشارة بعد" text="ستظهر هنا المقاطع التي تعتمدها الإدارة. يمكنك الآن القراءة والحفظ."><Link className="btn" to="/tilawah">اذهب إلى التلاوة</Link></Empty>}</Wait></div>
}
export function Enrich() {
  const q = useLoad<Content[]>('/content/enrich')
  return <div className="stack"><Head title="الإثراء اللغوي" text="نصوص ومقاطع يضيفها معلمك." /><Wait q={q}>{q.data?.length ? <div className="grid2">{q.data.map(v => <article className="card stack" key={v.id}><h2>{v.title}</h2>{v.url && <Video url={v.url} title={v.title} />}{v.body && <p style={{ whiteSpace: 'pre-wrap' }}>{v.body}</p>}</article>)}</div> : <Empty title="لا توجد مواد بعد" text="ستظهر هنا حين ينشرها معلمك." />}</Wait></div>
}
