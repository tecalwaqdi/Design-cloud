export const BASE = process.env.BASE ?? 'http://localhost:8787'
/** عميل بجلسة مستقلة */
export function client() {
  let cookie = ''
  return async (path, method = 'GET', body, headers = {}) => {
    const r = await fetch(BASE + '/api' + path, { method, headers: { origin: BASE, 'content-type': 'application/json', cookie, ...headers }, body: body && JSON.stringify(body) })
    const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]
    return { s: r.status, d: await r.json() }
  }
}
