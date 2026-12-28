import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { GAMES, GAME_MIN, type Game, JOURNEY, LETTERS, STAGES, journeyOf } from '../../shared/config'
import { type Content, type Gain, Btn, Check, Head, Icon, Video, Wait, api, count, shuffle, useAct, useApp, useLoad, useSurahs } from '../core'
import { RULES, type Rule, tajweed } from '../../shared/tajweed'
import { letterInfo } from '../letters'
import { Emblem } from '../motif'

/* ——— رحلة النور ——— */
const lamps = (n: number) => count(n, 'مصباح واحد', 'مصباحان', 'مصابيح', 'مصباحًا')
export function JourneyStrip({ m }: { m: Record<string, number> }) {
  const j = journeyOf(m)
  return <Link className="journey navy" to="/journey"><span className="row between nowrap"><span><small>رحلة النور</small><strong>{j.name}</strong></span><Icon n={j.icon} size={34} /></span>
    <span className="lamps" role="img" aria-label={`أضأت ${j.lit} من ${JOURNEY.step}`}>{Array.from({ length: JOURNEY.step }, (_, i) => <i key={i} className={i < j.lit ? 'on' : ''}><Icon n="lamp" size={20} /></i>)}<i className={'box' + (j.ready ? ' on' : '')}><Icon n="gift" size={22} /></i></span>
    <span className="row between nowrap"><span>{j.ready ? 'وصلت! افتح صندوقك' : `بقي ${lamps(JOURNEY.step - j.lit)} لتصل إلى الصندوق`}</span><Icon n="next" /></span></Link>
}
const X = [50, 76, 62, 36, 22, 50], ROW = 92
export function Journey() {
  const q = useLoad('/achievements'), act = useAct(), { gain, user } = useApp(), here = useRef<HTMLDivElement>(null), [won, setWon] = useState(false), j = q.data && journeyOf(q.data.metrics)
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }) }, [j?.stage, j?.lit])
  const open = () => act.run(async () => { const g = await api<Gain>('/chest', 'POST', {}); setWon(true); gain(g); setTimeout(() => setWon(false), 1200); await q.load() })
  return <div className="stack"><Head title="رحلة النور" text={`كل مهمة تنجزها تضيء مصباحًا. وبعد كل ${JOURNEY.step} مصابيح صندوق فيه ${JOURNEY.points} نقطة.`} />
    <Wait q={q}>{j && <div className="map">{Array.from({ length: j.stage + 2 }, (_, k) => { const [name, icon] = STAGES[k % STAGES.length], past = k < j.stage, now = k === j.stage, lit = past ? JOURNEY.step : now ? j.lit : 0, h = ROW * X.length + 20
      return <section key={k} className={'leg' + (k > j.stage ? ' locked' : '')} aria-label={`المحطة ${k + 1}: ${name}`}><header><Emblem icon={icon} on={!(k > j.stage)} size={30} /><div><small>المحطة {k + 1}</small><h2>{name}</h2></div>{past && <span className="chip ok"><Icon n="check" size={16} />أكملتها</span>}{k > j.stage && <span className="chip">التالية</span>}</header>
        {now && <div className="trail" style={{ height: h }}><svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden><path d={X.map((x, i) => { const y = ROW * (i + .5); return i ? `C ${X[i - 1]} ${y - ROW / 2} ${x} ${y - ROW / 2} ${x} ${y}` : `M ${x} ${y}` }).join(' ')} /></svg>
          {X.map((x, i) => { const box = i === JOURNEY.step, on = i < lit, me = now && i === lit, at = { left: `${x}%`, top: ROW * (i + .5) }
            return <div key={i} ref={me ? here : undefined} className={'stop' + (on ? ' on' : '') + (me ? ' me' : '') + (box ? ' chest' : '')} style={at}>{box ? <button type="button" disabled={!me || act.busy || user?.role !== 'student'} aria-label={me ? 'افتح الصندوق' : 'الصندوق، لم تصل إليه بعد'} onClick={open}><Icon n="gift" size={36} /></button> : <span role="img" aria-label={`المصباح ${i + 1}: ${on ? 'مضاء' : 'لم يُضأ بعد'}`}><Icon n="lamp" size={26} /></span>}{me && <b>{box ? 'افتح الصندوق' : 'أنت هنا'}</b>}</div> })}</div>}</section> })}</div>}</Wait>
    {won && <div className="pop" aria-hidden><i><Icon n="gift" size={56} /></i></div>}
    <Link className="btn big full" to="/">مهام اليوم<Icon n="next" /></Link></div>
}

/* ——— تحدي الدقيقة ——— */
const TIME = 60, CALM = 10
const GAME: Record<Game, [string, string]> = { gap: ['search', 'أكمل الآية بالكلمة الصحيحة'], order: ['repeat', 'المس كلمات الآية بالترتيب'], makhraj: ['articulation', 'اختر مخرج الحرف'], sign: ['sign', 'شاهد الإشارة واختر الكلمة'], match: ['dict', 'اقلب بطاقتين متشابهتين'], tajweed: ['wave', 'اختر حكم التجويد'] }
type Q = { ask: string; words?: string[]; gap?: number; url?: string; from?: string; answer: string[]; opts: string[]; quran?: boolean }
const PLACES = [...new Set(LETTERS.map(l => letterInfo(l).place))]
export function Games() {
  const { has, settings } = useApp(), best = useLoad<Record<string, number>>('/game'), dict = useLoad<Content[]>(has('sign') ? '/content/dict' : null), surahs = useSurahs(), [g, setG] = useState<Game>(), [calm, setCalm] = useState(() => localStorage.getItem('tj-calm') === '1')
  // آيات قصيرة من السور المتاحة، بلا كلمة مكررة حتى يكون الجواب واحدًا
  const pool = useMemo(() => surahs.flatMap(s => s.ayahs.map((t, i) => ({ w: t.split(' '), from: `${s.name} ${i + 1}` }))).filter(a => a.w.length >= 3 && a.w.length <= 7 && new Set(a.w).size === a.w.length), [settings.surahs]) // eslint-disable-line
  const signs = [...new Map((dict.data ?? []).filter(c => c.url).map(c => [c.title, c])).values()], list = (Object.keys(GAMES) as Game[]).filter(k => k === 'makhraj' ? has('articulation') : k === 'sign' ? signs.length >= 4 : pool.length > 3)
  const all = useMemo(() => [...new Set(pool.flatMap(a => a.w))], [pool])
  const hits = useMemo(() => surahs.flatMap(s => s.ayahs.flatMap((t, i) => { const l = tajweed(t); return l.map(h => ({ ...h, from: `${s.name} ${i + 1}`, also: l.filter(x => x.w.includes(h.w) || h.w.includes(x.w)).map(x => x.k) })) })), [settings.surahs]) // eslint-disable-line
  const make = (k: Game, last?: string): Q => {
    if (k === 'tajweed') { const kind = shuffle([...new Set(hits.map(h => h.k))])[0], h = shuffle(hits.filter(x => x.k === kind))[0], n = (r: Rule) => RULES[r][0]; return { ask: h.w, words: [h.w], from: h.from, answer: [n(h.k)], opts: shuffle([n(h.k), ...shuffle((Object.keys(RULES) as Rule[]).filter(r => !h.also.includes(r))).slice(0, 2).map(n)]) } }
    if (k === 'makhraj') { const l = shuffle(LETTERS.filter(x => x !== last))[0], p = letterInfo(l).place; return { ask: l, answer: [p], opts: shuffle([p, ...shuffle(PLACES.filter(x => x !== p)).slice(0, 2)]) } }
    if (k === 'sign') { const c = shuffle(signs.filter(x => x.title !== last))[0]; return { ask: c.title, url: c.url, answer: [c.title], opts: shuffle([c.title, ...shuffle(signs.filter(x => x.id !== c.id)).slice(0, 3).map(x => x.title)]) } }
    const a = shuffle(pool.filter(x => x.from !== last))[0]
    if (k === 'order') return { ask: a.from, from: a.from, answer: a.w, opts: shuffle(a.w), quran: true }
    const i = Math.floor(Math.random() * a.w.length); return { ask: a.from, from: a.from, words: a.w, gap: i, answer: [a.w[i]], opts: shuffle([a.w[i], ...shuffle(all.filter(w => !a.w.includes(w))).slice(0, 2)]), quran: true }
  }
  if (g === 'match') return <Match words={all} onClose={() => { setG(undefined); best.load() }} />
  if (g) return <Round key={g} game={g} calm={calm} make={l => make(g, l)} onClose={() => { setG(undefined); best.load() }} />
  return <div className="stack"><Head title="تحدي الدقيقة" text="كم جوابًا صحيحًا تجمع في دقيقة واحدة؟" />
    <Wait q={best}><div className="games">{list.map(k => <button key={k} type="button" className="game" onClick={() => setG(k)}><Icon n={GAME[k][0]} size={34} /><span className="grow"><strong>{GAMES[k]}</strong><small>{GAME[k][1]}</small></span>{best.data?.[k] ? <span className="chip gold"><Icon n="trophy" size={16} />{best.data[k]}</span> : <Icon n="play" />}</button>)}</div></Wait>
    <div className="card"><Check label="العب بدون وقت" hint={`${CALM} أسئلة على مهلك، وتُحتسب مثل غيرها`} checked={calm} onChange={v => { setCalm(v); localStorage.setItem('tj-calm', v ? '1' : '0') }} /></div></div>
}
/** لعبة الذاكرة: بلا وقت، وثلاثة مستويات */
function Match({ words, onClose }: { words: string[]; onClose: () => void }) {
  const deal = (n: number) => shuffle(shuffle(words).slice(0, n).flatMap(w => [w, w])), [n, setN] = useState(3), [cards, setCards] = useState(() => deal(3)), [up, setUp] = useState<number[]>([]), [got, setGot] = useState<string[]>([]), [tries, setTries] = useState(0), { gain, user, toast, pop } = useApp(), t = useRef(0), won = got.length === n
  useEffect(() => () => clearTimeout(t.current), [])
  const start = (k: number) => { clearTimeout(t.current); setN(k); setCards(deal(k)); setUp([]); setGot([]); setTries(0) }
  const flip = (i: number) => {
    if (up.length === 2 || up.includes(i) || got.includes(cards[i])) return
    const u = [...up, i]; setUp(u); if (u.length < 2) return; setTries(tries + 1)
    if (cards[u[0]] !== cards[u[1]]) { t.current = window.setTimeout(() => setUp([]), 1100); return }
    const g = [...got, cards[i]]; setGot(g); setUp([]); pop(); if (g.length === n && user?.role === 'student') api('/game', 'POST', { game: 'match', score: n }).then(r => r.gain && gain(r.gain), e => toast(e.message, true))
  }
  return <div className="stack round"><div className="row between nowrap"><Btn kind="quiet sm" icon="x" onClick={onClose}>خروج</Btn><strong className="num">{got.length} من {n}</strong><span className="muted num">{tries} محاولة</span></div><h1 className="ask">{won ? 'أحسنت، طابقتها كلها' : GAME.match[1]}</h1>
    <div className="row" role="group" aria-label="المستوى">{([[3, 'سهل'], [6, 'متوسط'], [8, 'صعب']] as const).map(([k, l]) => <Btn key={k} kind={k === n ? 'on sm' : 'quiet sm'} aria-pressed={k === n} onClick={() => start(k)}>{l}</Btn>)}</div>
    <div className={'memo' + (n === 8 ? ' four' : '')}>{cards.map((w, i) => { const on = up.includes(i) || got.includes(w); return <button key={i} type="button" className={on ? got.includes(w) ? 'ok' : 'up' : ''} aria-label={on ? w : `بطاقة ${i + 1} مقلوبة`} onClick={() => flip(i)}>{on ? <span className="qw">{w}</span> : <Icon n="star" size={24} />}</button> })}</div>
    {won && <Again onAgain={() => start(n)} onClose={onClose} />}</div>
}
function Round({ game, calm, make, onClose }: { game: Game; calm: boolean; make: (last?: string) => Q; onClose: () => void }) {
  const { gain, user, toast } = useApp(), [q, setQ] = useState(() => make()), [n, setN] = useState(0), [score, setScore] = useState(0), [run, setRun] = useState(0), [put, setPut] = useState<string[]>([]), [bad, setBad] = useState(''), [lock, setLock] = useState(false)
  const [left, setLeft] = useState(TIME), [end, setEnd] = useState<{ best: number; record: boolean } | null>(null), stop = useRef(Date.now() + TIME * 1000), over = useRef(false), pts = useRef(0), wait = useRef(0), h = useRef<HTMLHeadingElement>(null)
  const finish = async () => {
    if (over.current) return; over.current = true; clearTimeout(wait.current); const s = pts.current
    if (user?.role !== 'student') return setEnd({ best: s, record: false })
    try { const r = await api('/game', 'POST', { game, score: Math.min(150, s) }); setEnd(r); if (r.gain) gain(r.gain) } catch (e: any) { toast(e.message, true); setEnd({ best: s, record: false }) }
  }
  useEffect(() => { if (calm) return; const t = setInterval(() => { const s = Math.max(0, Math.ceil((stop.current - Date.now()) / 1000)); setLeft(s); if (!s) finish() }, 200); return () => clearInterval(t) }, [calm]) // eslint-disable-line
  useEffect(() => () => clearTimeout(wait.current), [])
  useEffect(() => { if (end) h.current?.focus() }, [end])
  const next = () => { setLock(false); setBad(''); setPut([]); if (calm && n + 1 >= CALM) return finish(); setN(n + 1); setQ(make(q.ask)) }
  const tap = (o: string) => {
    if (lock || over.current || put.includes(o)) return
    if (o !== q.answer[put.length]) { setBad(o); setRun(0); if (q.answer.length === 1) { setLock(true); wait.current = window.setTimeout(next, 1300) } return }
    const p = [...put, o]; setPut(p); setBad(''); if (p.length < q.answer.length) return
    pts.current++; setScore(pts.current); setRun(run + 1); setLock(true); wait.current = window.setTimeout(next, 450)
  }
  if (end) return <div className="stack round done"><Emblem icon={end.record ? 'trophy' : 'star'} size={64} /><h1 ref={h} tabIndex={-1}>{end.record ? 'رقم جديد لك!' : score ? 'أحسنت' : 'محاولة جيدة'}</h1><p className="tally"><b className="num">{score}</b> {score === 1 ? 'جواب صحيح' : score > 2 && score < 11 ? 'أجوبة صحيحة' : 'جوابًا صحيحًا'}</p><p className="muted">{score < GAME_MIN ? `اجمع ${GAME_MIN} أجوبة لتُحتسب لك المهمة.` : `أفضل نتيجة لك: ${end.best}`}</p>
    <Again onAgain={() => { over.current = false; pts.current = 0; stop.current = Date.now() + TIME * 1000; setLeft(TIME); setScore(0); setRun(0); setN(0); setPut([]); setBad(''); setLock(false); setQ(make(q.ask)); setEnd(null) }} onClose={onClose} /></div>
  const solved = lock && !bad
  return <div className="stack round"><div className="row between nowrap"><Btn kind="quiet sm" icon="x" onClick={onClose}>خروج</Btn><strong className="score" aria-label={`نقاطك ${score}`}><Icon n="star" size={22} />{score}</strong>{run > 2 && <span className="chip gold"><Icon n="flame" size={16} />{run} متتالية</span>}<span className="num clock" role="timer">{calm ? `${n + 1} من ${CALM}` : `${left} ث`}</span></div>
    <div className={'bar' + (!calm && left <= 10 ? ' hurry' : '')} aria-hidden><i style={{ width: `${(calm ? (n + 1) / CALM : left / TIME) * 100}%` }} /></div>
    <h1 className="ask">{GAME[game][1]}</h1>
    <section className={'plate' + (solved ? ' ok' : '')}>{q.url ? <Video key={q.url} url={q.url} title="إشارة الكلمة" /> : q.words ? <p className="quran" data-quran>{q.words.map((w, i) => <span key={i}>{i === q.gap && !lock ? <span className="gap" role="img" aria-label="كلمة ناقصة">ــــ</span> : i === q.gap ? <mark>{w}</mark> : w} </span>)}</p> : game === 'order' ? <p className="quran" data-quran>{put.length ? put.join(' ') : <span className="muted small">…</span>}</p> : <p className="glyph">{q.ask}</p>}{q.from && <small>سورة {q.from}</small>}</section>
    <div className={q.quran ? 'words' : 'picks'}>{q.opts.map(o => { const right = lock && o === q.answer[0], used = game === 'order' && put.includes(o); return <button key={o} type="button" className={(q.quran ? 'word' : 'pick') + (bad === o ? ' no' : right && game !== 'order' ? ' ok' : '')} style={used ? { visibility: 'hidden' } : undefined} disabled={lock} onClick={() => tap(o)}>{o}</button> })}</div>
    <p className="sr" role="status">{bad ? 'ليس هذا الجواب' : solved ? 'صحيح' : ''}</p></div>
}
const Again = ({ onAgain, onClose }: { onAgain: () => void; onClose: () => void }) => <div className="stack"><Btn kind="big full" icon="repeat" onClick={onAgain}>العب مرة أخرى</Btn><Btn kind="big full quiet" onClick={onClose}>لعبة أخرى</Btn></div>
