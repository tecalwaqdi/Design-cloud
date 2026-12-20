import { FILES } from "./files.gen";

interface Env {
  API: Fetcher;
}

const TYPES: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", json: "application/json", webmanifest: "application/manifest+json", png: "image/png" };
const decoded = new Map<string, Uint8Array>();
const body = (file: string) => {
  const v = FILES[file]!;
  if (!v.startsWith("b64:")) return v;
  let b = decoded.get(file);
  if (!b) decoded.set(file, (b = Uint8Array.from(atob(v.slice(4)), (c) => c.charCodeAt(0))));
  return b;
};
const SECURITY: Record<string, string> = {
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "content-security-policy":
    "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

/** Admin edge worker: serves the SPA and proxies /api/v1/admin/* to the private API worker (same-origin cookies). */
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      const path = url.pathname.slice(4);
      if (!path.startsWith("/v1/admin/")) return new Response("Not found", { status: 404 });
      const res = await env.API.fetch(new Request(`https://api.internal${path}${url.search}`, req));
      const out = new Response(res.body, res);
      out.headers.set("cache-control", "no-store");
      return out;
    }
    const file = FILES[url.pathname] !== undefined ? url.pathname : "/index.html"; // SPA fallback
    const ext = file.split(".").pop()!;
    const headers = new Headers({ "content-type": TYPES[ext] ?? "application/octet-stream", ...SECURITY });
    headers.set("cache-control", file.startsWith("/assets/") ? "public, max-age=31536000, immutable" : file.endsWith(".png") ? "public, max-age=86400" : "no-cache");
    if (file === "/sw.js") headers.set("service-worker-allowed", "/");
    return new Response(body(file), { headers });
  },
};
