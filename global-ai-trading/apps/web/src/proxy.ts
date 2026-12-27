import { NextRequest, NextResponse } from 'next/server';

/** A strict content policy with a fresh nonce for every page. No outside script, image or connection is allowed. */
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64'), dev = process.env.NODE_ENV !== 'production';
  const csp = [`default-src 'self'`, `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self'`, `connect-src 'self'${dev ? ' ws:' : ''}`, `worker-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'`].join('; ');
  const h = new Headers(req.headers);
  h.set('x-nonce', nonce); h.set('content-security-policy', csp);
  const res = NextResponse.next({ request: { headers: h } });
  res.headers.set('content-security-policy', csp);
  res.headers.set('x-frame-options', 'DENY');
  res.headers.set('x-content-type-options', 'nosniff');
  res.headers.set('referrer-policy', 'no-referrer');
  res.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  return res;
}
export const config = { matcher: ['/((?!api|ws|_next/static|_next/image|.*\\..*).*)'] };
