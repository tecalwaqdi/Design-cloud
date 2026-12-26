/** يحوّل رابط المقطع إلى مشغّل يعمل داخل المنصة، أو null إن كانت المنصة لا تسمح بذلك */
export type Media = { kind: 'video' | 'audio' | 'image' | 'frame'; src: string }
const EXT: Record<string, Media['kind']> = { mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', mp3: 'audio', m4a: 'audio', ogg: 'audio', wav: 'audio', weba: 'audio', jpg: 'image', jpeg: 'image', png: 'image', webp: 'image' }
export const FRAME_HOSTS = ['www.youtube-nocookie.com', 'player.vimeo.com', 'drive.google.com', 'geo.dailymotion.com', 'www.tiktok.com', 'www.facebook.com', 'www.instagram.com', 'streamable.com', 'www.loom.com']
export const localMedia = (url: string) => /^\/api\/media\/(\d+)\.(\w+)$/.exec(url)

export function resolveMedia(url: string): Media | null {
  const l = localMedia(url)
  if (l) return EXT[l[2]] ? { kind: EXT[l[2]], src: url } : null
  let u: URL; try { u = new URL(url) } catch { return null }
  if (u.protocol !== 'https:') return null
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname, f = (src: string): Media => ({ kind: 'frame', src }), at = (re: RegExp) => re.exec(p)
  let m: RegExpExecArray | null
  if (h === 'youtu.be' || h === 'youtube.com' || h === 'youtube-nocookie.com') {
    const id = h === 'youtu.be' ? p.slice(1).split('/')[0] : u.searchParams.get('v') ?? at(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] ?? ''
    if (!/^[\w-]{11}$/.test(id)) return null
    const t = parseInt(u.searchParams.get('t') ?? u.searchParams.get('start') ?? '')
    return f(`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&cc_load_policy=1${t > 0 ? '&start=' + t : ''}`)
  }
  if (h === 'vimeo.com' && (m = at(/^\/(?:.*\/)?(\d{6,})(?:\/(\w+))?\/?$/))) return f(`https://player.vimeo.com/video/${m[1]}?dnt=1${m[2] ?? u.searchParams.get('h') ? '&h=' + (m[2] ?? encodeURIComponent(u.searchParams.get('h')!)) : ''}`)
  if (h === 'player.vimeo.com' && (m = at(/^\/video\/(\d+)/))) return f(`https://player.vimeo.com/video/${m[1]}?dnt=1`)
  if (h === 'drive.google.com' && (m = at(/^\/file\/d\/([\w-]+)/))) return f(`https://drive.google.com/file/d/${m[1]}/preview`)
  if ((h === 'dailymotion.com' && (m = at(/^\/video\/(\w+)/))) || (h === 'dai.ly' && (m = at(/^\/(\w+)/)))) return f(`https://geo.dailymotion.com/player.html?video=${m[1]}`)
  if (h === 'tiktok.com' && (m = at(/\/video\/(\d+)/))) return f(`https://www.tiktok.com/player/v1/${m[1]}?rel=0`)
  if (h === 'facebook.com' && /\/(videos|watch|reel)\b/.test(p)) return f(`https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(url)}`)
  if (h === 'instagram.com' && (m = at(/\/(reel|p|tv)\/([\w-]+)/))) return f(`https://www.instagram.com/${m[1]}/${m[2]}/embed`)
  if (h === 'streamable.com' && (m = at(/^\/(?:e\/)?(\w+)$/))) return f(`https://streamable.com/e/${m[1]}`)
  if (h === 'loom.com' && (m = at(/^\/(?:share|embed)\/(\w+)/))) return f(`https://www.loom.com/embed/${m[1]}`)
  const k = EXT[/\.(\w+)$/.exec(p)?.[1].toLowerCase() ?? '']
  return k ? { kind: k, src: url } : null
}

/** أنواع الملفات المسموح رفعها وامتداد كل منها */
export const UPLOAD_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/webm': 'weba', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'text/vtt': 'vtt' }
export const MAX_UPLOAD = 500 * 1024 * 1024
export const STUDENT_UPLOAD = 100 * 1024 * 1024
export const PART = 8 * 1024 * 1024
