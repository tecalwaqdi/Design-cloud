import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Btn, type Content, Empty, Field, Head, Icon, Modal, Video, Wait, shuffle, surahName, useApp, useLoad } from '../core'
import { TOPICS, topicOf } from '../../shared/config'
import { allWords, findWords, formsOf, savedWords, toggleWord, wordKey } from '../words'

/** إشارة الكلمة ومعناها وأين وردت */
export function WordSheet({ list, onClose }: { list: Content[]; onClose: () => void }) {
  const [saved, setSaved] = useState(savedWords)
  return <Modal title={list[0].title} onClose={onClose}>{list.map(c => { const f = formsOf(c.data), at = [...new Set(allWords().filter(x => f.includes(x.w)).flatMap(x => x.surahs))].sort((a, b) => a - b)
    return <div className="stack" key={c.id}>{f.length > 0 && <p className="quran" style={{ textAlign: 'center' }}>{f.slice(0, 6).join('   ')}</p>}<Video url={c.url} title={`إشارة ${c.title}`} captions={c.captions} /><div><Btn kind={saved.includes(c.id) ? 'on sm' : 'quiet sm'} icon="star" aria-pressed={saved.includes(c.id)} onClick={() => setSaved(toggleWord(c.id))}>{saved.includes(c.id) ? 'محفوظة' : 'احفظ الكلمة'}</Btn></div>{c.body && <p style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>}{at.length > 0 && <p className="row small"><span className="muted">وردت في:</span>{at.slice(0, 8).map(s => <Link key={s} className="chip" to={`/tilawah?s=${s}`} onClick={onClose}>{surahName(s)}</Link>)}{at.length > 8 && <span className="muted">و{at.length - 8} غيرها</span>}</p>}</div> })}</Modal>
}
/** نص الآية، وكل كلمة لها إشارة تُلمس */
export function useDict(on: boolean) {
  const q = useLoad<Content[]>(on ? '/content/dict' : null), [open, setOpen] = useState<Content[]>()
  const map = useMemo(() => { const m = new Map<string, Content[]>(); for (const c of q.data ?? []) for (const f of formsOf(c.data)) m.set(f, [...m.get(f) ?? [], c]); return m }, [q.data])
  const text = (t: string) => map.size ? t.split(' ').map((w, i) => { const c = map.get(wordKey(w)); return <span key={i}>{i > 0 && ' '}{c ? <button type="button" className="dw" aria-label={`${w}، شاهد إشارتها`} onClick={() => setOpen(c)}>{w}</button> : w}</span> }) : t
  return { text, any: map.size > 0, sheet: open && <WordSheet list={open} onClose={() => setOpen(undefined)} /> }
}

function Quiz({ list, onClose }: { list: Content[]; onClose: () => void }) {
  const { log, toast } = useApp(), [qs] = useState(() => shuffle(list).slice(0, 6).map(a => ({ a, opts: shuffle([a, ...shuffle(list.filter(x => x.title !== a.title)).slice(0, 3)]) }))), [n, setN] = useState(0), [miss, setMiss] = useState<number[]>([]), h = useRef<HTMLHeadingElement>(null), q = qs[n]
  useEffect(() => { h.current?.focus() }, [n])
  if (!q) return <Empty icon="check" title="أنهيت التدريب"><Btn onClick={onClose}>كل الكلمات</Btn></Empty>
  const pick = async (c: Content) => { if (c.id !== q.a.id) { setMiss([...miss, c.id]); return toast('ليست هذه. شاهد الإشارة مرة أخرى.', true) } if (!miss.length) await log('word', q.a.id); setMiss([]); setN(n + 1) }
  return <section className="card stack"><div className="row between"><h2 ref={h} tabIndex={-1}>ما الكلمة التي تراها بالإشارة؟</h2><Btn kind="quiet sm" onClick={onClose}>كل الكلمات</Btn></div><div className="steps" role="img" aria-label={`السؤال ${n + 1} من ${qs.length}`}>{qs.map((_, i) => <i key={i} className={i <= n ? 'on' : ''} />)}</div>
    <Video key={q.a.id} url={q.a.url} title="إشارة الكلمة" /><div className="grid2">{q.opts.map(c => <Btn key={c.id} kind="quiet big" disabled={miss.includes(c.id)} onClick={() => pick(c)}>{c.title}</Btn>)}</div></section>
}
export function Dict() {
  const q = useLoad<Content[]>('/content/dict'), prog = useLoad<{ word: string[] }>('/progress'), [s, setS] = useState(''), [open, setOpen] = useState<Content>(), [quiz, setQuiz] = useState(false), [topic, setTopic] = useState(''), all = q.data ?? [], topics = TOPICS.filter(t => all.some(c => topicOf(c) === t))
  const hit = useMemo(() => { const all = (q.data ?? []).filter(c => !topic || (topic === '*' ? savedWords().includes(c.id) : topicOf(c) === topic)); if (!s.trim()) return all; const f = new Set(findWords(s).map(x => x.w)); return all.filter(c => c.title.includes(s.trim()) || c.body.includes(s.trim()) || formsOf(c.data).some(x => f.has(x))) }, [s, topic, q.data, open]) // eslint-disable-line
  if (quiz) return <div className="stack"><Head title="قاموس الإشارة" /><Quiz list={hit.length >= 4 ? hit : all} onClose={() => { setQuiz(false); prog.load() }} /></div>
  return <div className="stack"><Head title="قاموس الإشارة" text="اختر تصنيفًا، أو ابحث عن كلمة لترى إشارتها."><Link className="btn quiet" to="/say"><Icon n="pen" />اكتب وشاهد</Link>{all.length >= 4 && <Btn icon="play" onClick={() => setQuiz(true)}>اختبر نفسك</Btn>}</Head>
    <Wait q={q}>{all.length ? <><Field label="ابحث عن كلمة"><input type="search" value={s} onChange={e => setS(e.target.value)} placeholder="مثل: الرحمن" /></Field>{topics.length > 1 && <div className="row" role="group" aria-label="التصنيف">{['', ...(savedWords().length ? ['*'] : []), ...topics].map(t => <Btn key={t} kind={t === topic ? 'on sm' : 'quiet sm'} aria-pressed={t === topic} onClick={() => setTopic(t)}>{t === '*' ? 'المحفوظة' : t || 'الكل'}<small className="num">{t === '*' ? all.filter(c => savedWords().includes(c.id)).length : t ? all.filter(c => topicOf(c) === t).length : all.length}</small></Btn>)}</div>}{hit.length ? <ul className="grid3">{hit.map(c => <li key={c.id}><button type="button" className="tile" style={{ width: '100%', cursor: 'pointer', textAlign: 'start' }} onClick={() => setOpen(c)}><span className="ico"><Icon n="sign" /></span><span className="grow"><strong>{c.title}</strong><br />{c.data ? <span className="qw muted" style={{ fontSize: '1.3rem' }}>{formsOf(c.data)[0]}</span> : <small className="muted">{topicOf(c)}</small>}</span>{prog.data?.word.includes(String(c.id)) && <span className="chip ok"><Icon n="check" size={16} />أعرفها</span>}</button></li>)}</ul> : <Empty icon="search" title="لم نجد هذه الكلمة" text="قد لا تكون إشارتها أُضيفت بعد." />}</> : <Empty icon="sign" title="لم تُضف كلمات بعد" text="ستظهر هنا إشارات الكلمات حين تعتمدها الإدارة." />}</Wait>{open && <WordSheet list={[open]} onClose={() => setOpen(undefined)} />}</div>
}
