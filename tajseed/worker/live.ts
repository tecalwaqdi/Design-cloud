import app from './index'
import { FILES, HEADERS } from './files.gen'
/** نسخة النشر: الواجهة مضمّنة في الخادم. تُبنى بـ npm run deploy */
export default {
  scheduled: app.scheduled,
  fetch(req: Request, env: any, ctx: ExecutionContext) {
    const { pathname: p } = new URL(req.url)
    if (p === '/api' || p.startsWith('/api/')) return app.fetch(req, env, ctx)
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 })
    const hit = Object.hasOwn(FILES, p) ? FILES[p] : null, asset = p.startsWith('/assets/')
    if (!hit && asset) return new Response('Not found', { status: 404, headers: HEADERS })
    const [type, data] = hit ?? FILES['/index.html']
    return new Response(req.method === 'HEAD' ? null : Uint8Array.from(atob(data), c => c.charCodeAt(0)), { headers: { ...HEADERS, 'Content-Type': type, 'Cache-Control': asset ? 'public, max-age=31536000, immutable' : 'no-cache' } })
  },
}
