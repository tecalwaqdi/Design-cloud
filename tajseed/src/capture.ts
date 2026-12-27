/* الكاميرا والميكروفون من مكان واحد.
   سفاري على الآيفون يرفض الميكروفون ما دام صوت الصفحة في وضع «تشغيل فقط»، فنبدّل الوضع قبل الطلب ونعيده بعده. */
let idle = 'auto', holds = 0
const apply = () => { const s = (navigator as any).audioSession; if (s) try { s.type = holds ? 'play-and-record' : idle } catch { /* متصفح أقدم */ } }
/** التلاوة تُسمع حتى مع زر الصامت، ما لم يكن الميكروفون مفتوحًا */
export const playbackSession = () => { idle = 'playback'; apply() }
/** يحجز وضع التسجيل ويعيد دالة لإنهائه */
export function holdMic() { let on = true; holds++; apply(); return () => { if (on) { on = false; holds--; apply() } } }
export async function capture(c: MediaStreamConstraints) {
  const free = c.audio ? holdMic() : () => {}
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError')
    const s = await navigator.mediaDevices.getUserMedia(c)
    for (const t of s.getAudioTracks()) { const stop = t.stop.bind(t); t.stop = () => { stop(); free() }; t.addEventListener('ended', free) }
    return s
  } catch (e) { free(); throw e }
}
export const refused = (e: any, what: string) => e?.name === 'NotAllowedError' ? `لم يُسمح باستخدام ${what}. فعّل الإذن لهذا الموقع من إعدادات المتصفح، ثم حاول مرة أخرى.` : e?.name === 'NotFoundError' ? `لم نجد ${what} في هذا الجهاز.` : e?.name === 'NotSupportedError' ? `هذا المتصفح لا يتيح ${what}. افتح المنصة من سفاري أو كروم.` : `تعذّر تشغيل ${what}. أغلق التطبيقات الأخرى التي تستخدمه، ثم حاول مرة أخرى.`
