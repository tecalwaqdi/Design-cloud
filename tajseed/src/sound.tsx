import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Btn, Icon, ar, useApp } from './core'

/* ——— الصوت المهيأ لضعيف السمع: تقوية ووضوح وأذن وسرعة وتكرار ——— */
export type Snd = { rate: number; repeat: number; boost: number; clear: boolean; ear: 'both' | 'right' | 'left' }
const KEY = 'tj-sound', BASE: Snd = { rate: 1, repeat: 1, boost: 1, clear: false, ear: 'both' }, subs = new Set<() => void>()
let cur: Snd = BASE
try { cur = { ...BASE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { /* تخزين غير متاح */ }
export const snd = () => cur
export const useSnd = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, snd)
export function setSnd(p: Partial<Snd>) { cur = { ...cur, ...p }; try { localStorage.setItem(KEY, JSON.stringify(cur)) } catch { /* لا يُحفظ */ } apply(); subs.forEach(f => f()) }

let ctx: AudioContext | undefined, g: { input: GainNode; hp: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode; gain: GainNode; pan: StereoPannerNode; out: AnalyserNode } | undefined
const wired = new WeakSet<HTMLMediaElement>()
function apply() {
  if (!g) return
  g.hp.frequency.value = cur.clear ? 180 : 20; g.mid.gain.value = cur.clear ? 6 : 0; g.high.gain.value = cur.clear ? 6 : 0
  g.gain.gain.value = cur.boost; g.pan.pan.value = cur.ear === 'right' ? 1 : cur.ear === 'left' ? -1 : 0
}
export function audioCtx() {
  if (!ctx) {
    ctx = new AudioContext(); const f = (type: BiquadFilterType, freq: number) => { const n = ctx!.createBiquadFilter(); n.type = type; n.frequency.value = freq; return n }
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 12; comp.attack.value = .003 // يمنع القفزات العالية بعد التقوية
    g = { input: ctx.createGain(), hp: f('highpass', 20), mid: f('peaking', 2500), high: f('highshelf', 4000), gain: ctx.createGain(), pan: ctx.createStereoPanner(), out: ctx.createAnalyser() }
    g.input.channelCount = 1; g.input.channelCountMode = 'explicit' // قناة واحدة حتى لا يضيع شيء عند اختيار أذن
    g.input.connect(g.hp).connect(g.mid).connect(g.high).connect(g.gain).connect(comp).connect(g.pan).connect(ctx.destination); comp.connect(g.out); apply()
    const s = (navigator as any).audioSession; if (s) try { s.type = 'playback' } catch { /* متصفح أقدم */ } // الآيفون: يعمل مع زر الصامت
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}
export function route(el: HTMLMediaElement) { try { const c = audioCtx(); if (!wired.has(el)) { c.createMediaElementSource(el).connect(g!.input); wired.add(el) } } catch { /* يعمل الصوت بلا تهيئة */ } }
/** صوت جديد. الملف الخارجي يحتاج إذن المصدر للتهيئة؛ plain يشغّله بلا تهيئة */
export function sound(src: string, tuned: boolean, plain = false) {
  const el = new Audio(); if (tuned && !plain) el.crossOrigin = 'anonymous'
  el.src = src; if (tuned) { el.preservesPitch = true; el.defaultPlaybackRate = el.playbackRate = cur.rate; if (!plain) route(el) }
  return el
}

const Pick = <T,>({ label, opts, value, on }: { label: string; opts: [T, string][]; value: T; on: (v: T) => void }) =>
  <div className="stack tight" role="group" aria-label={label}><strong>{label}</strong><div className="row">{opts.map(([v, l]) => <Btn key={l} kind={v === value ? 'on sm' : 'quiet sm'} aria-pressed={v === value} onClick={() => on(v)}>{l}</Btn>)}</div></div>
export function SoundPanel() {
  const s = useSnd(), { settings, toast } = useApp(), a = useRef<HTMLAudioElement | null>(null), [on, setOn] = useState(false)
  const stop = () => { a.current?.pause(); a.current = null; setOn(false) }
  useEffect(() => stop, []); useEffect(() => { if (a.current) a.current.playbackRate = s.rate }, [s.rate])
  const go = (plain = false) => { const el = sound(settings.reciter_teach + '001001.mp3', true, plain); a.current = el; el.loop = true; setOn(true); const bad = () => { if (a.current !== el) return; if (!plain) return go(true); stop(); toast('تعذّر تشغيل التلاوة. تأكد من الإنترنت ثم حاول مرة أخرى.', true) }; el.onerror = bad; el.play().catch(e => e.name !== 'AbortError' && bad()) }
  return <div className="stack"><p className="muted">شغّل التجربة، ثم غيّر الأزرار حتى تسمع أوضح. ابدأ بصوت جهاز منخفض وارفعه تدريجيًا.</p>
    <div className="row"><Btn icon={on ? 'pause' : 'play'} onClick={() => on ? stop() : go()}>{on ? 'أوقف التجربة' : 'جرّب الصوت'}</Btn>{on && <Scope />}</div>
    <div className="grid2"><Pick label="قوة الصوت" value={s.boost} on={boost => setSnd({ boost })} opts={[[1, 'عادية'], [1.7, 'أقوى'], [2.6, 'الأقوى']]} />
      <Pick label="وضوح الحروف" value={s.clear} on={clear => setSnd({ clear })} opts={[[false, 'عادي'], [true, 'أبرز الحروف الرقيقة']]} />
      <Pick label="السرعة" value={s.rate} on={rate => setSnd({ rate })} opts={[[.6, 'بطيئة جدًا'], [.8, 'بطيئة'], [1, 'عادية']]} />
      <Pick label="تكرار كل آية" value={s.repeat} on={repeat => setSnd({ repeat })} opts={[[1, 'مرة'], [2, 'مرتان'], [3, '3 مرات'], [5, '5 مرات']]} />
      <Pick label="الأذن (بالسماعات)" value={s.ear} on={ear => setSnd({ ear: ear as Snd['ear'] })} opts={[['both', 'الاثنتان'], ['right', 'اليمنى'], ['left', 'اليسرى']]} /></div>
    <small className="muted">تُحفظ في هذا الجهاز. هي وسيلة مساعدة ولا تغني عن السماعة الطبية.</small></div>
}
/** يظهر حيث تُسمع التلاوة */
export const SoundBox = () => useApp().has('clarity') ? <details className="card soundbox"><summary><Icon n="sliders" /><strong>جهّز الصوت لسمعك</strong></summary><SoundPanel /></details> : null

/* ——— رؤية الصوت ——— */
const rms = (an: AnalyserNode, b: Float32Array<ArrayBuffer>) => { an.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; return Math.sqrt(s / b.length) }
/** شريط حي: الأطول ممدود، والأعلى قوي. من المايكروفون إن أُعطي، وإلا من التلاوة */
export function Scope({ stream, onLevel }: { stream?: MediaStream; onLevel?: (v: number, t: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null), cb = useRef(onLevel); cb.current = onLevel
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!, k = audioCtx(); let an = g!.out, src: MediaStreamAudioSourceNode | undefined, raf = 0, last = 0
    if (stream) { an = k.createAnalyser(); src = k.createMediaStreamSource(stream); src.connect(an) }
    const buf = new Float32Array(an.fftSize), n = 64, h: number[] = Array(n).fill(0), color = getComputedStyle(c).color
    const draw = (t: number) => { raf = requestAnimationFrame(draw); if (t - last < 45) return; last = t; const v = rms(an, buf); cb.current?.(v, t); h.push(Math.min(1, Math.sqrt(v) * 1.7)); h.shift(); x.clearRect(0, 0, c.width, c.height); x.fillStyle = color; const w = c.width / n; h.forEach((v, i) => { const y = Math.max(4, v * c.height); x.fillRect(c.width - (i + 1) * w + 1, (c.height - y) / 2, w - 2, y) }) }
    raf = requestAnimationFrame(draw); return () => { cancelAnimationFrame(raf); src?.disconnect() }
  }, [stream])
  return <canvas ref={cv} className="scope" width={512} height={96} role="img" aria-label="شكل الصوت الآن" />
}
type Sh = { bars: number[]; secs: number }
async function shape(src: Blob | string): Promise<Sh> {
  const b = await audioCtx().decodeAudioData(typeof src === 'string' ? await (await fetch(src)).arrayBuffer() : await src.arrayBuffer()), d = b.getChannelData(0), step = Math.max(1, Math.floor(b.sampleRate * .04)), e: number[] = []
  for (let i = 0; i + step <= d.length; i += step) { let s = 0; for (let j = i; j < i + step; j++) s += d[j] * d[j]; e.push(Math.sqrt(s / step)) }
  const max = Math.max(...e, .001), loud = (v: number) => v > max * .12, a = e.findIndex(loud), z = e.findLastIndex(loud), cut = a < 0 ? [] : e.slice(a, z + 1) // بلا الصمت في الطرفين
  return { bars: cut.map(v => v / max), secs: cut.length * .04 }
}
/** المعلم والطالب على مقياس زمني واحد */
export function Compare({ teacher, mine }: { teacher?: string; mine?: Blob }) {
  const [t, setT] = useState<Sh>(), [m, setM] = useState<Sh>()
  useEffect(() => { let on = true; setT(undefined); if (teacher && mine) shape(teacher).then(x => on && setT(x), () => {}); return () => { on = false } }, [teacher, mine])
  useEffect(() => { let on = true; setM(undefined); if (mine) shape(mine).then(x => on && setM(x), () => {}); return () => { on = false } }, [mine])
  if (!m) return null
  const w = Math.max(m.bars.length, t?.bars.length ?? 0, 12)
  const Row = ({ s, l, c }: { s: Sh; l: string; c: string }) => <div className="shape"><span><strong>{l}</strong><small className="num">{ar(Math.round(s.secs * 10) / 10)} ث</small></span><svg viewBox={`0 0 ${w} 20`} preserveAspectRatio="none" role="img" aria-label={`${l}: ${s.secs.toFixed(1)} ثانية`} style={{ color: c }}>{s.bars.map((v, i) => <rect key={i} x={w - i - .9} y={10 - v * 9.5} width=".8" height={v * 19 + .5} fill="currentColor" />)}</svg></div>
  return <div className="stack tight">{t && <Row s={t} l="المعلم" c="var(--gold)" />}<Row s={m} l="أنا" c="var(--brand)" /><small className="muted">الأعرض أطول زمنًا، والأعلى أقوى. الشكل يبيّن الطول والقوة، ومعلمك هو من يحكم على صحة النطق.</small></div>
}
/** مايكروفون للقياس فقط، بلا تسجيل */
export function useMeter() {
  const { toast } = useApp(), [stream, set] = useState<MediaStream>(), st = useRef<MediaStream | undefined>(undefined), dead = useRef(false)
  const stop = () => { st.current?.getTracks().forEach(t => t.stop()); st.current = undefined; set(undefined) }
  useEffect(() => { dead.current = false; return () => { dead.current = true; st.current?.getTracks().forEach(t => t.stop()) } }, [])
  const start = async () => { try { audioCtx(); const s = await navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false } }); if (dead.current) { s.getTracks().forEach(t => t.stop()); return false } st.current = s; set(s); return true } catch { toast('لم يعمل الميكروفون. اسمح به من إعدادات المتصفح.', true); return false } }
  return { stream, start, stop }
}
