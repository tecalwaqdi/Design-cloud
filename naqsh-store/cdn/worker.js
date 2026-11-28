// Serves NAQSH storefront media (animated WebP banners, logo) from Workers KV.
const TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
export default {
  async fetch(request, env) {
    const key = decodeURIComponent(new URL(request.url).pathname.slice(1));
    if (!/^[\w.-]+\.(webp|png|jpg)$/.test(key)) return new Response('Not found', { status: 404 });
    const body = await env.MEDIA.get(key, 'arrayBuffer');
    if (!body) return new Response('Not found', { status: 404 });
    return new Response(body, { headers: {
      'Content-Type': TYPES[key.split('.').pop()],
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*' } });
  }
};
