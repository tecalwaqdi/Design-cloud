const api = process.env.API_URL ?? 'http://127.0.0.1:4000';
/** The panel and the API share one origin, so the session cookie stays SameSite=Strict. */
export default {
  output: 'standalone',
  outputFileTracingRoot: new URL('../../', import.meta.url).pathname,
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() { return [{ source: '/api/:path*', destination: `${api}/api/:path*` }, { source: '/ws', destination: `${api}/ws` }]; },
};
