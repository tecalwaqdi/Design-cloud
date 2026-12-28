import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveMedia } from '../../shared/embed'
import { topicOf } from '../../shared/config'
import { Btn, type Content, Empty, Head, Icon, Video, Wait, api, useAct, useApp, useLoad } from '../core'
import { plain } from '../words'

type Step = { word: string; c?: Content; part?: boolean }
/** يحوّل الجملة إلى مقاطع: أطول عبارة معروفة أولًا، ثم الكلمة دون «ال» وحروف العطف، ثم تهجئتها بالحروف */
export function toSigns(text: string, list: Content[]): Step[] {
  const map = new Map<string, Content>(), abc = new Map<string, Content>()
  for (const c of list) for (const t of c.title.split(/[\/،,]/)) { const k = plain(t); if (!k) continue; if (topicOf(c) === 'الحروف') abc.set(k.replace(/^حرف /, ''), c); else if (!map.has(k)) map.set(k, c) }
  const raw = text.replace(/[،,.!؟?؛:\n]/g, ' ').split(/\s+/).filter(Boolean), key = raw.map(plain), out: Step[] = []
  for (let i = 0; i < raw.length;) {
    let n = Math.min(5, raw.length - i); while (n > 0 && !map.has(key.slice(i, i + n).join(' '))) n--
    if (n) { out.push({ word: raw.slice(i, i + n).join(' '), c: map.get(key.slice(i, i + n).join(' ')) }); i += n; continue }
    const w = key[i], near = [w.replace(/^ال/, ''), 'ال' + w, w.replace(/^[وف]/, ''), w.replace(/^[وف]?ال/, ''), w.replace(/^[بل]/, ''), w.replace(/^بال/, 'ال'), w.replace(/^لل/, 'ال'), w.replace(/(ي|ك|ه|ها|نا|كم|هم)$/, '')].find(k => k !== w && k.length > 1 && map.has(k))
    if (near) out.push({ word: raw[i], c: map.get(near) })
    else if (w && [...w].every(l => abc.has(l))) [...w].forEach(l => out.push({ word: l, c: abc.get(l), part: true }))
    else out.push({ word: raw[i] })
    i++
  }
  return out
}
export function Say() {
  const q = useLoad<Content[]>('/content/dict'), { user } = useApp(), act = useAct(), [t, setT] = useState(''), [said, setSaid] = useState(''), [i, setI] = useState(0), [asked, setAsked] = useState(''), [slow, setSlow] = useState(false), v = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (v.current) v.current.playbackRate = slow ? .5 : 1 }, [slow])
  const list = q.data ?? [], steps = useMemo(() => said ? toSigns(said, list) : [], [said, q.data]), s = steps[i], miss = [...new Set(steps.filter(x => !x.c).map(x => x.word))], m = s?.c && resolveMedia(s.c.url), last = i === steps.length - 1 // eslint-disable-line
  const show = (x: string) => { setT(x); setSaid(x.trim()); setI(0); setAsked('') }, words = [...new Set(list.filter(c => topicOf(c) !== 'الحروف').map(c => c.title.split(/[\/،,]/)[0].trim()))].slice(0, 12)
  return <div className="stack"><Head title="اكتب وشاهد" text="اكتب جملة، وشاهد إشارة كل كلمة بالترتيب." /><Wait q={q}>{!list.length ? <Empty icon="sign" title="لم تُضف كلمات بعد" text="ستعمل هذه الصفحة حين تُضاف كلمات إلى قاموس الإشارة." /> : <>
    <form className="card stack tight" onSubmit={e => { e.preventDefault(); if (t.trim()) show(t) }}><label className="field"><span>جملتك</span><textarea style={{ minHeight: '4.5rem' }} maxLength={200} value={t} onChange={e => setT(e.target.value)} placeholder={words.slice(0, 2).join(' ')} /></label><Btn type="submit" kind="big" icon="play" disabled={!t.trim()}>شاهد الإشارة</Btn>{!said && words.length > 0 && <><small className="muted">أو جرّب كلمة:</small><div className="row">{words.map(w => <Btn key={w} kind="quiet sm" onClick={() => show(w)}>{w}</Btn>)}</div></>}</form>
    {s && <section className="card stack"><div className="signs" role="list" aria-label="كلمات الجملة">{steps.map((x, k) => <button key={k} type="button" role="listitem" aria-current={k === i} className={(k === i ? 'on' : '') + (x.c ? '' : ' none') + (x.part ? ' part' : '')} onClick={() => setI(k)}>{x.word}</button>)}</div>
      <h2 className="saying" aria-live="polite">{s.word}</h2>
      {s.c && m?.kind === 'video' ? <video ref={v} key={i + said} onLoadedMetadata={e => { e.currentTarget.playbackRate = slow ? .5 : 1 }} className="video" src={m.src} autoPlay muted playsInline controls controlsList="nodownload" aria-label={`إشارة ${s.word}`} onEnded={() => { if (!last) setI(i + 1) }} /> : s.c ? <Video key={i + said} url={s.c.url} title={`إشارة ${s.word}`} /> : <div className="nosign"><Icon n="sign" size={40} /><p>إشارة هذه الكلمة لم تُضف بعد.</p></div>}
      <div className="row between pager"><Btn kind="quiet" disabled={!i} onClick={() => setI(i - 1)}><Icon n="back" />السابقة</Btn><span className="num muted">{i + 1} من {steps.length}</span>{last ? <Btn kind="quiet" icon="repeat" onClick={() => setI(0)}>من البداية</Btn> : <Btn onClick={() => setI(i + 1)}>التالية<Icon n="next" /></Btn>}</div>
      {m?.kind === 'video' && <div><Btn kind={slow ? 'on sm' : 'quiet sm'} icon="slow" aria-pressed={slow} onClick={() => setSlow(!slow)}>إشارة بطيئة</Btn></div>}
      {miss.length > 0 && <div className="notice"><Icon n="alert" /><div className="stack tight"><p>كلمات بلا إشارة: {miss.join('، ')}</p>{user?.role === 'student' && (asked === said ? <strong>وصل طلبك إلى الإدارة</strong> : <Btn kind="quiet sm" icon="send" disabled={act.busy} onClick={() => act.run(async () => { await api('/suggestions', 'POST', { kind: 'كلمة إشارة', body: 'أرجو إضافة إشارة: ' + miss.join('، ') }); setAsked(said) })}>اطلب إضافتها</Btn>)}</div></div>}</section>}</>}</Wait></div>
}
