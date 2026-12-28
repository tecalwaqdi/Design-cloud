// يضمّن dist داخل الخادم، للنشر حين يتعذّر رفع الملفات الثابتة منفصلة
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', json: 'application/json', webmanifest: 'application/manifest+json' }
const files = {}
for (const e of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || e.name === '_headers') continue
  const p = `${e.parentPath}/${e.name}`, ext = e.name.split('.').pop(); if (!TYPES[ext]) throw new Error('نوع غير معروف: ' + p)
  files[p.slice(4)] = [TYPES[ext], readFileSync(p).toString('base64')]
}
const headers = {}; let all = false
for (const l of readFileSync('dist/_headers', 'utf8').split('\n')) { if (/^\S/.test(l)) all = l.trim() === '/*'; else if (all && l.trim()) { const i = l.indexOf(':'); headers[l.slice(0, i).trim()] = l.slice(i + 1).trim() } }
writeFileSync('worker/files.gen.ts', `export const FILES: Record<string, [string, string]> = ${JSON.stringify(files)}\nexport const HEADERS: Record<string, string> = ${JSON.stringify(headers)}\n`)
console.log(Object.keys(files).length, 'files,', Object.keys(headers).length, 'headers')
