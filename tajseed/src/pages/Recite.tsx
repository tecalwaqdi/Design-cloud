import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { STUDENT_UPLOAD } from '../../shared/embed'
import { ALL_SURAHS, Btn, Empty, Field, Head, Icon, Video, Wait, api, count, shuffle, surahName, upload, useAct, useApp, useLoad, useRecorder, when } from '../core'
import { SurahPick, useSurah } from './Learn'

export type Rec = { id: number; student_id: number; student: string; need: string; surah: number; from_ayah: number; to_ayah: number; url: string; touch: string; note: string; status: 'new' | 'ok' | 'again'; reply: string; reply_url: string; marks: string; teacher: string | null; seen: number; created_at: string; reviewed_at: string | null }
export type Mark = { t: number; text: string }
export const REC: Record<string, [string, string]> = { new: ['بانتظار المعلم', 'plain'], ok: ['مقبول', 'ok'], again: ['أعد المحاولة', 'gold'] }
export const range = (r: { surah: number; from_ayah: number; to_ayah: number }) => `سورة ${surahName(r.surah)}، ${r.from_ayah === r.to_ayah ? `الآية ${r.from_ayah}` : `الآيات ${r.from_ayah} إلى ${r.to_ayah}`}`
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const Ayahs = ({ s, from, to }: { s: number; from: number; to: number }) => <div>{ALL_SURAHS.find(x => x.id === s)!.ayahs.slice(from - 1, to).map((t, i) => <p className="quran" data-quran key={i}>{t} <small className="muted num">({from + i})</small></p>)}</div>

/** تصوير أو تسجيل ثم معاينة. لا يُرفع شيء قبل الضغط على الإرسال */
export function Recorder({ sign, reply, onClip, max = 180 }: { sign: boolean; reply?: boolean; onClip: (b: Blob | null) => void; max?: number }) {
  const [mode, setMode] = useState<'video' | 'audio'>('video'), [clip, setClip] = useState<{ url: string; kind: string }>(), [left, setLeft] = useState(0), file = useRef<HTMLInputElement>(null), view = useRef<HTMLVideoElement>(null), { toast } = useApp()
  const take = (b: Blob) => { if (!b.size) return toast('لم يُسجَّل شيء. حاول مرة أخرى.', true); setClip({ url: URL.createObjectURL(b), kind: b.type.startsWith('audio') ? 'audio' : 'video' }); onClip(b) }
  const rec = useRecorder(take, { video: mode === 'video', audio: !sign, max, preview: view })
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url) }, [clip])
  // عدّ تنازلي: لغة الإشارة تحتاج اليدين
  useEffect(() => { if (!left) return; const t = setTimeout(() => { if (left === 1) rec.go(); setLeft(left - 1) }, 1000); return () => clearTimeout(t) }, [left]) // eslint-disable-line
  const start = async (m: 'video' | 'audio') => { setMode(m); if (await rec.open(m === 'video')) m === 'video' ? setLeft(3) : rec.go() }
  const again = () => { setClip(undefined); onClip(null) }
  if (clip) return <div className="stack tight">{clip.kind === 'video' ? <video className="video" src={clip.url} controls playsInline aria-label="معاينة تسجيلك" /> : <audio src={clip.url} controls style={{ width: '100%' }} aria-label="معاينة تسجيلك" />}<div><Btn kind="quiet" icon="repeat" onClick={again}>أعد التسجيل</Btn></div></div>
  return <div className="stack tight"><div className="cam" hidden={!(rec.ready && mode === 'video')}><video ref={view} className="video" autoPlay muted playsInline aria-label="صورتك الآن" />{left > 0 && <b role="status">{left}</b>}</div>
    {rec.on && <p className="row num" role="timer"><span className="dot" />{clock(rec.secs)} من {clock(max)}</p>}
    {rec.on ? <Btn kind="bad big" icon="stop" onClick={rec.stop}>أوقف التسجيل</Btn> : left > 0 ? <Btn kind="quiet" onClick={() => { setLeft(0); rec.close() }}>ألغِ</Btn> : <div className="row"><Btn icon="camera" onClick={() => start('video')}>{reply ? 'صوّر ردك' : sign ? 'صوّر تسميعك بالإشارة' : 'سجّل فيديو'}</Btn>{!sign && <Btn kind="quiet" icon="mic" onClick={() => start('audio')}>سجّل صوتًا فقط</Btn>}
      <Btn kind="quiet" icon="upload" onClick={() => file.current?.click()}>اختر مقطعًا من جهازك</Btn><input ref={file} type="file" hidden accept={sign ? 'video/*' : 'video/*,audio/*'} aria-label="مقطع من جهازك" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f && f.size > STUDENT_UPLOAD) toast('المقطع أكبر من 100 ميجابايت. اختر مقطعًا أقصر.', true); else if (f) take(f) }} /></div>}</div>
}

/** تسميع بلا صوت ولا كاميرا: ترتيب كلمات الآيات من الذاكرة */
export type Touch = { wrong: number; words: number; hard: number[] }
export function TouchRecite({ s, from, to, onDone }: { s: number; from: number; to: number; onDone: (t: Touch) => void }) {
  const sr = ALL_SURAHS.find(x => x.id === s)!, make = (k: number) => { const w = sr.ayahs[k - 1].split(' '), other = shuffle([...new Set(sr.ayahs.flatMap(a => a.split(' ')))].filter(x => !w.includes(x))).slice(0, 2); return shuffle([...w, ...other]).map((w, id) => ({ w, id })) }
  const [n, setN] = useState(from), [pool, setPool] = useState(() => make(from)), [put, setPut] = useState<string[]>([]), [no, setNo] = useState(-1), t = useRef<Touch>({ wrong: 0, words: 0, hard: [] }), { toast, pop } = useApp(), words = sr.ayahs[n - 1].split(' ')
  const tap = (p: { w: string; id: number }) => {
    if (p.w !== words[put.length]) { t.current.wrong++; if (!t.current.hard.includes(n)) t.current.hard.push(n); setNo(p.id); return toast('ليست الكلمة التالية. خذ وقتك وجرّب غيرها.', true) }
    const x = [...put, p.w]; setNo(-1); t.current.words++
    if (x.length < words.length) { setPut(x); return setPool(pool.filter(y => y.id !== p.id)) }
    pop(); if (n === to) return onDone({ ...t.current }); setN(n + 1); setPut([]); setPool(make(n + 1))
  }
  return <div className="stack tight"><p className="row between"><strong>الآية {n}: المس كلماتها بالترتيب</strong><span className="num muted">{n - from + 1} من {to - from + 1}</span></p><div className="target quran" aria-label="الآية كما رتبتها" aria-live="polite">{put.join(' ')}</div><div className="words">{pool.map(p => <button key={p.id} type="button" className={'word' + (no === p.id ? ' no' : '')} onClick={() => tap(p)}>{p.w}</button>)}</div></div>
}
export const TouchResult = ({ touch }: { touch: string }) => { const t: Touch = JSON.parse(touch); return <div className="notice ok"><Icon n="touch" /><div><strong>تسميع باللمس</strong><p>رتّب {t.words} كلمة من الذاكرة، {t.wrong ? `وأخطأ ${count(t.wrong, 'مرة واحدة', 'مرتين', 'مرات', 'مرة')}` : 'بلا أي خطأ'}.{t.hard.length > 0 && ` آيات تحتاج مراجعة: ${t.hard.join('، ')}`}</p></div></div> }

/** بطاقة تسميع واحدة، للطالب وولي الأمر */
export function RecCard({ r, children, name }: { r: Rec; children?: ReactNode; name?: boolean }) {
  const v = useRef<HTMLMediaElement>(null), marks: Mark[] = JSON.parse(r.marks)
  return <article className="card stack"><div className="row between"><div><h3>{name ? r.student : range(r)}</h3><small className="muted">{name && range(r) + ' · '}{when(r.created_at)}</small></div><span className="row">{!r.seen && <span className="chip">رد جديد</span>}<span className={'chip ' + REC[r.status][1]}>{REC[r.status][0]}</span></span></div>
    {r.touch ? <TouchResult touch={r.touch} /> : <Video url={r.url} title={`تسميع ${range(r)}`} vref={v} />}{r.note && <p className="muted">رسالة الطالب: {r.note}</p>}
    {marks.length > 0 && <ul className="stack tight">{marks.map((m, i) => <li key={i}><button type="button" className="markbtn" onClick={() => { const e = v.current; if (e) { e.currentTime = m.t; e.pause(); e.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }}><b className="num">{clock(m.t)}</b><span>{m.text}</span></button></li>)}</ul>}
    {(r.reply || r.reply_url) && <div className={'notice' + (r.status === 'ok' ? ' ok' : '')}><div className="stack tight grow"><strong>رد {r.teacher ?? 'المعلم'}</strong>{r.reply && <p style={{ whiteSpace: 'pre-wrap' }}>{r.reply}</p>}{r.reply_url && <Video url={r.reply_url} title="رد المعلم" />}</div></div>}{children}</article>
}

export function Recite() {
  const { has, user, toast } = useApp(), sign = has('sign'), { list, s, set } = useSurah(), [q, setQ] = useSearchParams(), hist = useLoad<Rec[]>('/recite'), act = useAct(), n = s.ayahs.length, ok = (v: string | null, d: number) => Math.min(n, Math.max(1, Number(v) || d))
  const [from, setFrom] = useState(() => ok(q.get('from'), 1)), [to, setTo] = useState(() => ok(q.get('to'), Math.min(n, 3))), [show, setShow] = useState(false), [clip, setClip] = useState<Blob | null>(null), [p, setP] = useState(-1), [key, setKey] = useState(0), [del, setDel] = useState(0), [touch, setTouch] = useState(false), [res, setRes] = useState<Touch | null>(null), [note, setNote] = useState(''), cur = useRef(s.id)
  useEffect(() => { if (cur.current !== s.id) { cur.current = s.id; setFrom(1); setTo(Math.min(n, 3)) } }, [s.id, n]); useEffect(() => { setRes(null); setKey(k => k + 1); setClip(null) }, [s.id, from, to, touch])
  const send = () => act.run(async () => { try { setP(0); const body = touch ? { touch: res } : { url: await upload(clip!, setP) }; await api('/recite', 'POST', { surah: s.id, from, to, note, ...body }); setClip(null); setRes(null); setNote(''); setKey(k => k + 1); await hist.load() } finally { setP(-1) } }, 'وصل تسميعك إلى معلمك')
  const opts = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => <option key={i} value={a + i}>{a + i}</option>)
  return <div className="stack"><Head title="التسميع" text={sign ? 'سمّع بالإشارة أمام الكاميرا، ويرد عليك معلمك بتعليق أو بمقطع إشارة.' : 'سجّل تسميعك بالصوت أو الفيديو، أو رتّب الكلمات باللمس دون كلام، ويرد عليك معلمك.'} />
    <section className="card stack"><h2>تسميع جديد</h2><div className="row"><SurahPick list={list} value={s.id} onChange={set} /><Field label="من آية"><select value={from} onChange={e => { const v = +e.target.value; setFrom(v); if (to < v) setTo(v) }}>{opts(1, n)}</select></Field><Field label="إلى آية"><select value={to} onChange={e => setTo(+e.target.value)}>{opts(from, n)}</select></Field></div>
      {!touch && <div><Btn kind={show ? 'on sm' : 'quiet sm'} icon={show ? 'eye-off' : 'eye'} aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'أخفِ الآيات' : 'أظهر الآيات'}</Btn></div>}{show && <Ayahs s={s.id} from={from} to={to} />}
      {user!.role === 'student' ? <><div className="row" role="group" aria-label="طريقة التسميع"><Btn kind={touch ? 'quiet' : 'on'} icon={sign ? 'hand' : 'mic'} aria-pressed={!touch} onClick={() => setTouch(false)}>{sign ? 'بالإشارة' : 'بالصوت أو الفيديو'}</Btn><Btn kind={touch ? 'on' : 'quiet'} icon="touch" aria-pressed={touch} onClick={() => { setTouch(true); setShow(false) }}>باللمس دون كلام</Btn></div>
        {!touch ? <Recorder key={key} sign={sign} onClip={setClip} /> : res ? <><TouchResult touch={JSON.stringify(res)} /><div><Btn kind="quiet sm" icon="repeat" onClick={() => { setRes(null); setKey(k => k + 1) }}>أعد الترتيب</Btn></div></> : <TouchRecite key={'t' + key} s={s.id} from={from} to={to} onDone={setRes} />}
        {(clip || res) && <Field label="رسالة لمعلمك (اختياري)" hint="مثل: الآية الثانية صعبة عليّ"><input value={note} maxLength={300} onChange={e => setNote(e.target.value)} /></Field>}{!touch && p >= 0 && <div role="status"><div className="bar"><i style={{ width: `${p * 100}%` }} /></div><small className="num">جارٍ الإرسال {Math.round(p * 100)}%</small></div>}{(clip || res) && <Btn kind="big" icon="upload" disabled={act.busy} onClick={send}>أرسله لمعلمك</Btn>}<small className="muted">لا يُرسل شيء حتى تضغط «أرسله». يراه معلمك وإدارة المنصة ومن ربطته من أهلك فقط، ويمكنك حذفه.</small></> : <p className="notice">هنا يصوّر الطالب تسميعه.</p>}</section>
    <section className="stack"><h2>تسميعاتي</h2><Wait q={hist}>{user!.role === 'student' && hist.data?.length ? <div className="grid2">{hist.data.map(r => <RecCard key={r.id} r={r}><div className="row">{r.status === 'again' && <Btn icon="repeat" onClick={() => { cur.current = r.surah; setQ({ s: String(r.surah) }); setFrom(r.from_ayah); setTo(r.to_ayah); scrollTo({ top: 0, behavior: 'smooth' }) }}>سمّعها مرة أخرى</Btn>}{del === r.id ? <><Btn kind="bad sm" disabled={act.busy} onClick={() => act.run(async () => { await api('/recite/' + r.id, 'DELETE'); await hist.load(); toast('حُذف المقطع') })}>احذفه نهائيًا</Btn><Btn kind="quiet sm" onClick={() => setDel(0)}>تراجع</Btn></> : <Btn kind="quiet sm" icon="trash" onClick={() => setDel(r.id)}>احذف</Btn>}</div></RecCard>)}</div> : <Empty icon="recite" title="لا تسميع بعد" text="اختر آية تتقنها، وسجّل أول تسميع لك." />}</Wait></section></div>
}
