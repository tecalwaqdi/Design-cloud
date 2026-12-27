import { type MutableRefObject, useCallback, useEffect, useRef, useState } from 'react'
import { Btn, Icon, api, useApp } from '../core'

/* البث من جهاز المعلم إلى كل طالب مباشرة. ترتيب المسارات ثابت: 0 صوت، 1 كاميرا، 2 شاشة،
   فيُبدَّل ما يُعرض دون إعادة الاتصال. وكاميرا الطالب تصل إلى المعلم وحده. */
const MAX = 12, uid = () => crypto.randomUUID()
const gathered = (pc: RTCPeerConnection) => new Promise<string>(ok => { const end = () => ok(pc.localDescription!.sdp); if (pc.iceGatheringState === 'complete') return end(); const t = setTimeout(end, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); end() } }) })
const newPeer = async (id: number) => new RTCPeerConnection({ iceServers: await api(`/live/${id}/ice`), bundlePolicy: 'max-bundle' })
const camera = (facing: string) => navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }).then(s => s.getVideoTracks()[0])
const microphone = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(s => s.getAudioTracks()[0])
const refused = (e: any, what: string) => e?.name === 'NotAllowedError' ? `لم تسمح باستخدام ${what}. فعّل الإذن من إعدادات المتصفح ثم حاول مرة أخرى.` : e?.name === 'NotFoundError' ? `لم نجد ${what} في هذا الجهاز.` : `تعذّر تشغيل ${what}. أغلق التطبيقات الأخرى التي تستخدمه ثم حاول مرة أخرى.`
const canShare = () => !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)
/** يمنع انطفاء شاشة الجوال أثناء البث */
function useAwake(on: boolean) { useEffect(() => { if (!on) return; let l: any, off = false; const get = () => { if (!document.hidden) (navigator as any).wakeLock?.request('screen').then((x: any) => { if (off) x.release(); else l = x }).catch(() => {}) }; get(); document.addEventListener('visibilitychange', get); return () => { off = true; l?.release?.(); document.removeEventListener('visibilitychange', get) } }, [on]) }

function Screen({ tracks, label, sound, mirror }: { tracks: (MediaStreamTrack | null | undefined)[]; label: string; sound?: boolean; mirror?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null), [quiet, setQuiet] = useState(false), list = tracks.filter(Boolean) as MediaStreamTrack[], key = list.map(t => t.id).join()
  useEffect(() => { const v = ref.current!; v.srcObject = list.length ? new MediaStream(list) : null; v.muted = !sound; v.play().catch(() => { v.muted = true; if (sound) setQuiet(true); v.play().catch(() => {}) }) }, [key, sound]) // eslint-disable-line
  const full = () => { const v = ref.current as any; (v.requestFullscreen ?? v.webkitEnterFullscreen)?.call(v) }
  return <figure className="screen"><video ref={ref} playsInline autoPlay aria-label={label} className={mirror ? 'mirror' : ''} /><figcaption><span>{label}</span>{quiet && <button type="button" onClick={() => { ref.current!.muted = false; setQuiet(false) }}><Icon n="speaker" size={20} />شغّل الصوت</button>}<button type="button" aria-label={`كبّر ${label}`} onClick={full}><Icon n="full" size={20} /></button></figcaption></figure>
}

type Peer = { pc: RTCPeerConnection; send: RTCRtpSender[]; got: MediaStreamTrack[] }
export function HostCast({ d, bg }: { d: any; bg: MutableRefObject<boolean> }) {
  const { toast } = useApp(), peers = useRef(new Map<number, Peer>()), done = useRef(new Set<string>()), tr = useRef<Record<'mic' | 'cam' | 'screen', MediaStreamTrack | null>>({ mic: null, cam: null, screen: null })
  const [cast, setCast] = useState(''), id = useRef(''), [, draw] = useState(0), [busy, setBusy] = useState(false), face = useRef('user'), again = () => draw(n => n + 1), alive = useRef(true)
  useAwake(!!cast)
  const tune = () => peers.current.forEach(p => [[1, peers.current.size > 4 ? 350e3 : 700e3], [2, peers.current.size > 4 ? 600e3 : 1200e3]].forEach(([i, max]) => { const s = p.send[i], o = s.getParameters(); if (o.encodings?.length) { o.encodings[0].maxBitrate = max; s.setParameters(o).catch(() => {}) } }))
  const list = () => [tr.current.mic, tr.current.cam, tr.current.screen]
  const publish = useCallback(async () => {
    const t = tr.current, on = !!(t.mic || t.cam || t.screen); if (!on) { peers.current.forEach(p => p.pc.close()); peers.current.clear(); id.current = '' } else id.current ||= uid()
    bg.current = on; if (alive.current) { setCast(id.current); again() }
    await Promise.all([...peers.current.values()].map(p => Promise.all(list().map((x, i) => p.send[i].replaceTrack(x)))))
    await api(`/live/${d.id}/cast`, 'POST', on ? { id: id.current, cam: !!t.cam, mic: !!t.mic, screen: !!t.screen } : {})
  }, [d.id]) // eslint-disable-line
  const set = async (k: 'mic' | 'cam' | 'screen', get: (() => Promise<MediaStreamTrack>) | null, what: string) => {
    if (busy) return; setBusy(true)
    try {
      const old = tr.current[k]; if (k === 'cam') old?.stop() // الجوال لا يفتح كاميرتين معًا
      const t = get ? await get() : null; if (!alive.current) return t?.stop(); if (k !== 'cam') old?.stop(); tr.current[k] = t
      if (t) { if (k === 'screen') t.contentHint = 'detail'; t.onended = () => { if (tr.current[k] === t) { tr.current[k] = null; publish().catch(() => {}) } } }
    } catch (e: any) { if (k === 'cam') tr.current.cam = null; if (!(k === 'screen' && e.name === 'NotAllowedError')) toast(refused(e, what), true); if (k !== 'cam') return }
    finally { setBusy(false) }
    try { await publish() } catch (e: any) { toast(e.message, true) }
  }
  const start = async () => { await set('mic', microphone, 'الميكروفون'); await set('cam', () => camera(face.current), 'الكاميرا') }
  const stop = () => { Object.values(tr.current).forEach(t => t?.stop()); tr.current = { mic: null, cam: null, screen: null }; return publish().catch(e => toast(e.message, true)) }
  useEffect(() => { alive.current = true; return () => { alive.current = false; if (id.current) stop() } }, []) // eslint-disable-line
  useEffect(() => {
    if (!id.current || d.cast?.id !== id.current) return
    for (const o of d.rtc ?? []) if (!done.current.has(o.oid)) { done.current.add(o.oid); (async () => {
      const old = peers.current.get(o.user_id); old?.pc.close(); peers.current.delete(o.user_id)
      if (peers.current.size >= MAX) return
      const pc = await newPeer(d.id); await pc.setRemoteDescription({ type: 'offer', sdp: o.offer })
      const ts = pc.getTransceivers(); ts.forEach((t, i) => { t.direction = i < 2 ? 'sendrecv' : 'sendonly' })
      const p: Peer = { pc, send: ts.map(t => t.sender), got: ts.slice(0, 2).map(t => t.receiver.track) }; peers.current.set(o.user_id, p)
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && peers.current.get(o.user_id) === p) { pc.close(); peers.current.delete(o.user_id) } if (pc.connectionState === 'connected') tune(); again() }
      await Promise.all(list().map((x, i) => p.send[i].replaceTrack(x))); await pc.setLocalDescription(await pc.createAnswer())
      await api(`/live/${d.id}/answer`, 'POST', { user: o.user_id, oid: o.oid, answer: await gathered(pc) })
    })().catch(e => { console.error(e); done.current.delete(o.oid) }) }
  }, [d]) // eslint-disable-line
  const t = tr.current, up = [...peers.current.values()].filter(p => p.pc.connectionState === 'connected').length, guests = d.people.filter((p: any) => (p.cam || p.mic) && peers.current.has(p.id))
  return <section className="card stack"><div className="row between"><h2>البث المباشر</h2>{cast && <span className="chip bad"><i className="dot" />{up ? `يشاهدك ${up}` : 'بانتظار الطلاب'}</span>}</div>
    {!cast ? <><p className="muted">{d.cast ? 'بث سابق توقف. ابدأ من جديد ليعود الطلاب.' : 'يشاهدك الطلاب هنا داخل الحلقة.'} يتسع البث لـ{MAX} طالبًا.</p><div className="row"><Btn kind="big" icon="video" disabled={busy} onClick={start}>ابدأ البث بالكاميرا</Btn>{canShare() && <Btn kind="big quiet" icon="screen" disabled={busy} onClick={() => set('screen', share, 'الشاشة')}>شارك الشاشة</Btn>}</div></>
      : <><div className={'stage' + (t.cam && t.screen ? ' two' : '')}>{t.screen && <Screen tracks={[t.screen]} label="شاشتك" />}{t.cam && <Screen tracks={[t.cam]} label="أنت" mirror={face.current === 'user'} />}</div>
        <div className="row"><Btn kind={t.cam ? 'on' : 'quiet'} icon={t.cam ? 'video' : 'video-off'} aria-pressed={!!t.cam} disabled={busy} onClick={() => set('cam', t.cam ? null : () => camera(face.current), 'الكاميرا')}>الكاميرا</Btn><Btn kind={t.mic ? 'on' : 'quiet'} icon={t.mic ? 'mic' : 'mic-off'} aria-pressed={!!t.mic} disabled={busy} onClick={() => set('mic', t.mic ? null : microphone, 'الميكروفون')}>الصوت</Btn>
          {canShare() ? <Btn kind={t.screen ? 'on' : 'quiet'} icon={t.screen ? 'screen-off' : 'screen'} aria-pressed={!!t.screen} disabled={busy} onClick={() => set('screen', t.screen ? null : share, 'الشاشة')}>{t.screen ? 'أوقف المشاركة' : 'شارك الشاشة'}</Btn> : t.cam && <Btn kind="quiet" icon="swap" disabled={busy} onClick={() => { face.current = face.current === 'user' ? 'environment' : 'user'; set('cam', () => camera(face.current), 'الكاميرا') }}>اقلب الكاميرا</Btn>}<Btn kind="bad" onClick={stop}>أوقف البث</Btn></div></>}
    {!canShare() && <p className="muted small">مشاركة الشاشة تعمل من الكمبيوتر. من الجوال اقلب الكاميرا لتعرض المصحف أو الورقة.</p>}
    {guests.length > 0 && <div className="guests">{guests.map((p: any) => <Screen key={p.id} tracks={peers.current.get(p.id)!.got} label={p.name} sound={!!p.mic} />)}</div>}</section>
}
const share = () => navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 } } }).then(s => s.getVideoTracks()[0])

export function Viewer({ d }: { d: any }) {
  const { toast } = useApp(), pc = useRef<RTCPeerConnection | null>(null), oid = useRef(''), set = useRef(false), mine = useRef<{ mic: MediaStreamTrack | null; cam: MediaStreamTrack | null }>({ mic: null, cam: null })
  const [got, setGot] = useState<MediaStreamTrack[]>([]), [state, setState] = useState('new'), [tries, setTries] = useState(0), [, draw] = useState(0), [busy, setBusy] = useState(false), cid = d.cast?.id as string | undefined
  useAwake(!!cid)
  useEffect(() => { setTries(0) }, [cid])
  useEffect(() => {
    if (!cid) { mine.current.mic?.stop(); mine.current.cam?.stop(); mine.current = { mic: null, cam: null }; return }
    let off = false, p: RTCPeerConnection | undefined, t = 0; const retry = (ms: number) => { clearTimeout(t); t = window.setTimeout(() => { if (!off) setTries(n => n + 1) }, ms) }
    setState('new'); set.current = false; oid.current = ''; retry(22000 + tries * 4000);
    (async () => {
      p = await newPeer(d.id); if (off) return p.close(); pc.current = p
      const ts = [p.addTransceiver('audio', { direction: 'sendrecv' }), p.addTransceiver('video', { direction: 'sendrecv' }), p.addTransceiver('video', { direction: 'recvonly' })]
      await ts[0].sender.replaceTrack(mine.current.mic); await ts[1].sender.replaceTrack(mine.current.cam); setGot(ts.map(x => x.receiver.track))
      p.onconnectionstatechange = () => { if (off) return; const s = p!.connectionState; setState(s); if (s === 'connected') { clearTimeout(t); tell() } else if (s === 'failed') retry(1500); else if (s === 'disconnected') retry(7000) }
      await p.setLocalDescription(await p.createOffer()); const offer = await gathered(p); if (off) return
      const o = uid(); await api(`/live/${d.id}/offer`, 'POST', { cast: cid, oid: o, offer }); oid.current = o
    })().catch(() => { if (!off) retry(4000) })
    return () => { off = true; clearTimeout(t); p?.close() }
  }, [cid, tries]) // eslint-disable-line
  useEffect(() => { const r = d.rtc; if (r?.answer && r.oid === oid.current && !set.current && pc.current?.signalingState === 'have-local-offer') { set.current = true; pc.current.setRemoteDescription({ type: 'answer', sdp: r.answer }).catch(() => setTries(n => n + 1)) } }, [d])
  useEffect(() => () => { mine.current.mic?.stop(); mine.current.cam?.stop() }, [])
  const tell = () => api(`/live/${d.id}/mycam`, 'POST', { cam: !!mine.current.cam, mic: !!mine.current.mic }).catch(() => {})
  const toggle = async (k: 'mic' | 'cam') => { if (busy) return; setBusy(true); try { const old = mine.current[k], t = old ? null : await (k === 'cam' ? camera('user') : microphone()); old?.stop(); mine.current[k] = t; await pc.current?.getTransceivers()[k === 'mic' ? 0 : 1]?.sender.replaceTrack(t); await tell(); draw(n => n + 1) } catch (e) { toast(refused(e, k === 'cam' ? 'الكاميرا' : 'الميكروفون'), true) } finally { setBusy(false) } }
  if (!cid) return null
  const c = d.cast, ok = state === 'connected', m = mine.current
  return <section className="stack">{ok ? <><div className={'stage' + (c.cam && c.screen ? ' two' : '')}>{c.screen && <Screen tracks={[got[2], !c.cam && c.mic ? got[0] : null]} sound={!c.cam && c.mic} label="شاشة المعلم" />}{c.cam && <Screen tracks={[got[1], c.mic ? got[0] : null]} sound={c.mic} label={d.teacher ?? 'المعلم'} />}{!c.cam && !c.screen && <Screen tracks={[got[0]]} sound label="صوت المعلم" />}{m.cam && <div className="self"><Screen tracks={[m.cam]} label="أنت" mirror /></div>}</div>
      <div className="row"><Btn kind={m.cam ? 'on' : 'quiet'} icon={m.cam ? 'video' : 'video-off'} aria-pressed={!!m.cam} disabled={busy} onClick={() => toggle('cam')}>{m.cam ? 'أغلق كاميرتي' : 'شغّل كاميرتي'}</Btn><Btn kind={m.mic ? 'on' : 'quiet'} icon={m.mic ? 'mic' : 'mic-off'} aria-pressed={!!m.mic} disabled={busy} onClick={() => toggle('mic')}>{m.mic ? 'أغلق صوتي' : 'شغّل صوتي'}</Btn><small className="muted">يراك ويسمعك معلمك فقط.</small></div></>
    : <div className="stage wait" role="status"><Icon n="video" size={40} /><p>{tries > 2 ? 'لم يصل البث بعد. جرّب شبكة أخرى، أو تابع السبورة والكتابة.' : 'المعلم يبث الآن. نوصلك بالبث…'}</p></div>}</section>
}
