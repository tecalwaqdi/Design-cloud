import { Hono, type Context } from "hono";
import { raw } from "hono/html";
import type { Child, FC } from "hono/jsx";
import type { ThemeSettings } from "@yuki/shared";
import { CSS, ICONS, JS, PAY_BADGES, SW } from "./assets";
import { UX_CSS, UX_JS } from "./ux";

interface Env {
  API: Fetcher;
}

type Card = { id: string; slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null; rating: number; ratingCount: number; type: string; durationDays: number | null; shortDescription: string; needsChoice?: boolean; hasOptions?: boolean; deliveryMode?: string };
type Boot = { theme: ThemeSettings; footerPages: { slug: string; title: string }[]; categories: { id: string; slug: string; name: string; imageUrl: string; parentId: string | null }[] };
type C = Context<{ Bindings: Env }>;

const app = new Hono<{ Bindings: Env }>();
const ASSET_VER = "17";

/**
 * Short-lived in-isolate cache for public catalogue data and anonymous HTML pages.
 * (The Cache API is a no-op on *.workers.dev; this keeps hot pages instant either way.) Admin edits show within ~30s.
 */
const TTL = 30_000;
const memo = new Map<string, { at: number; v: unknown }>();
const memoGet = <T,>(k: string): T | undefined => {
  const e = memo.get(k);
  if (!e) return undefined;
  if (Date.now() - e.at > TTL) {
    memo.delete(k);
    return undefined;
  }
  return e.v as T;
};
const memoSet = (k: string, v: unknown) => {
  if (memo.size > 400) memo.delete(memo.keys().next().value!);
  memo.set(k, { at: Date.now(), v });
};
const PUBLIC_DATA = /^\/(bootstrap|home|products|categories|reviews|pages|redirect)/;

let cardOpts = { showDiscountBadge: true, showCompareAt: true };

/** Internal call to the private API worker via service binding. */
async function call<T>(c: C, path: string): Promise<{ status: number; data: T }> {
  const cacheable = PUBLIC_DATA.test(path);
  if (cacheable) {
    const hit = memoGet<{ status: number; data: T }>(path);
    if (hit) {
      if (path === "/bootstrap") cardOpts = (hit.data as Boot).theme?.cards ?? cardOpts;
      return hit;
    }
  }
  const res = await c.env.API.fetch(new Request(`https://api.internal/v1/store${path}`, { headers: { "cf-connecting-ip": c.req.header("cf-connecting-ip") ?? "" } }));
  const out = { status: res.status, data: (await res.json()) as T };
  if (path === "/bootstrap") cardOpts = (out.data as Boot).theme?.cards ?? cardOpts;
  if (cacheable && res.status < 500) memoSet(path, out);
  return out;
}

const origin = (c: Context) => new URL(c.req.url).origin;
const num = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Price with the Saudi Riyal sign (private-use glyph from the embedded font). */
const Sar: FC<{ v: number }> = ({ v }) => (
  <>
    {num(v)}
    <i class="sar" aria-label="ريال سعودي">{"\uE900"}</i>
  </>
);
const waLink = (n: string, text?: string) => `https://wa.me/${n.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

// ─── Layout ──────────────────────────────────────────────────────────────────

const Layout: FC<{ boot: Boot; title: string; description?: string; canonical?: string; image?: string | null; jsonLd?: object; children?: Child; noindex?: boolean }> = (p) => {
  const t = p.boot.theme;
  const name = t.storeName.ar;
  const fontParam = encodeURIComponent(t.fontFamily).replace(/%20/g, "+");
  const socials = (Object.entries(t.social) as [keyof typeof ICONS, string][]).filter(([, url]) => url);
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
        <title>{p.title}</title>
        {p.description && <meta name="description" content={p.description} />}
        {p.canonical && <link rel="canonical" href={p.canonical} />}
        {p.noindex && <meta name="robots" content="noindex" />}
        <meta property="og:site_name" content={name} />
        <meta property="og:title" content={p.title} />
        {p.description && <meta property="og:description" content={p.description} />}
        {p.image && <meta property="og:image" content={p.image} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="theme-color" content={t.backgroundColor} />
        <link rel="manifest" href="/manifest.webmanifest" />
        {t.faviconUrl || t.logoUrl ? <link rel="icon" href={t.faviconUrl || t.logoUrl} /> : null}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <script type="speculationrules">{raw(JSON.stringify({ prerender: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: ["/api/*", "/account*", "/cart", "/login*", "/r/*", "/checkout/*", "/webhooks/*"] } }] }, eagerness: "moderate" }] }))}</script>
        <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${fontParam}:wght@400;500;600;700;800&display=swap`} />
        <link rel="stylesheet" href={`/assets/app.css?v=${ASSET_VER}`} />
        <link rel="stylesheet" href={`/assets/ux.css?v=${ASSET_VER}`} />
        <style>{raw(`:root{--primary:${t.primaryColor};--accent:${t.accentColor};--bg:${t.backgroundColor};--fg:${t.textColor};--card:${t.cardColor};--line:color-mix(in srgb,${t.textColor} 11%,transparent);--font:'${t.fontFamily.replace(/'/g, "")}'}`)}</style>
        {p.jsonLd && <script type="application/ld+json">{raw(JSON.stringify(p.jsonLd).replace(/</g, "\\u003c"))}</script>}
      </head>
      <body>
        <div id="splash" aria-hidden="true">
          <div class="mark">{t.logoUrl ? <img src={t.logoUrl} alt="" fetchpriority="high" /> : <b>{name.charAt(0)}</b>}</div>
          <div class="nm">{name}</div>
          <div class="bar"><i /></div>
        </div>
        <script>{raw("try{if(sessionStorage.getItem('yk_splash'))document.getElementById('splash').remove()}catch(e){}")}</script>
        <div id="nprog"><i /></div>
        {t.announcement.enabled && t.announcement.text && (
          <div class="announce">{t.announcement.link ? <a href={t.announcement.link}>{t.announcement.text}</a> : t.announcement.text}</div>
        )}
        <header class="site">
          <div class="container">
            <div class="bar">
              <a class="logo" href="/" aria-label={name}>
                {t.logoUrl ? <img src={t.logoUrl} alt={name} width={44} height={44} /> : <span>{name}</span>}
              </a>
              <div class="hicons">
                <button class="hicon" id="search-toggle" aria-label="بحث">{raw(ICONS.search)}</button>
                <a class="hicon" href="/cart" aria-label="السلة">{raw(ICONS.cart)}<span class="badge cart-count" hidden>0</span></a>
                <a class="hicon" href="/account" aria-label="حسابي">{raw(ICONS.user)}</a>
                <button class="hicon" id="menu-toggle" aria-label="القائمة">{raw(ICONS.menu)}</button>
              </div>
            </div>
            <form class="searchbar" action="/search" role="search">
              <input id="q" name="q" type="search" placeholder="ابحث عن منتج…" autocomplete="off" aria-label="بحث" />
              <div id="suggest" class="suggest" />
            </form>
          </div>
        </header>
        <div class="drawer-bg" />
        <nav class="drawer" aria-label="القائمة">
          <a href="/">الرئيسية</a>
          <a href="/search">جميع المنتجات</a>
          {p.boot.categories.length > 0 && <h3>الأقسام</h3>}
          {p.boot.categories.filter((x) => !x.parentId).map((x) => <a href={`/c/${encodeURIComponent(x.slug)}`}>{x.name}</a>)}
          <h3>حسابي</h3>
          <a href="/account">حسابي</a>
          <a href="/cart">السلة</a>
          {p.boot.footerPages.length > 0 && <h3>معلومات</h3>}
          {p.boot.footerPages.map((pg) => <a href={`/pages/${encodeURIComponent(pg.slug)}`}>{pg.title}</a>)}
        </nav>
        <main class="container">{p.children}</main>
        <footer class="site">
          <div class="container">
            <div class="fcols">
              <div>
                <div class="f-brand">{t.logoUrl && <img src={t.logoUrl} alt="" width={44} height={44} />}<span>{name}</span></div>
                {t.footerText && <p class="f-desc">{t.footerText}</p>}
                {socials.length > 0 && (
                  <div class="socials">
                    {socials.map(([k, url]) => <a href={url} target="_blank" rel="noopener" aria-label={k}>{raw(ICONS[k] ?? "")}</a>)}
                  </div>
                )}
              </div>
              <div>
                <h4>المتجر</h4>
                <a href="/">الرئيسية</a>
                <a href="/search">جميع المنتجات</a>
                {p.boot.footerPages.map((pg) => <a href={`/pages/${encodeURIComponent(pg.slug)}`}>{pg.title}</a>)}
              </div>
              <div>
                <h4>حسابي</h4>
                <a href="/account">حسابي</a>
                <a href="/account#orders">طلباتي</a>
                <a href="/cart">السلة</a>
              </div>
            </div>
            <div class="f-bottom">
              جميع الحقوق محفوظة © {new Date().getFullYear()} {name}
              {t.paymentBadges.length > 0 && <div class="pays">{t.paymentBadges.map((b) => <span class="pay" title={b}>{raw(PAY_BADGES[b] ?? b)}</span>)}</div>}
            </div>
          </div>
        </footer>
        {t.whatsapp && <a class="wa-float" href={waLink(t.whatsapp)} target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">{raw(ICONS.whatsapp)}</a>}
        {t.home.mobileBottomNav && <nav class="bnav" aria-label="التنقل">
          <a href="/" data-path="/">{raw(ICONS.home)}الرئيسية</a>
          <a href="/search" data-path="/search">{raw(ICONS.grid)}المنتجات</a>
          <button type="button" id="bnav-search">{raw(ICONS.search)}بحث</button>
          <a href="/cart" data-path="/cart">{raw(ICONS.cart)}<span class="badge cart-count" hidden>0</span>السلة</a>
          <a href="/account" data-path="/account">{raw(ICONS.user)}حسابي</a>
        </nav>}
        <div class="sheet-bg" />
        <aside class="sheet" aria-label="سلة التسوق">
          <header>سلة التسوق<button class="x" type="button" aria-label="إغلاق">✕</button></header>
          <div class="body" />
          <footer>
            <div class="tot"><span>الإجمالي</span><span /></div>
            <a class="btn" href="/cart">إتمام الطلب</a>
            <button class="btn ghost" type="button" data-close-sheet>متابعة التسوق</button>
          </footer>
        </aside>
        <button class="totop" type="button" aria-label="أعلى الصفحة">↑</button>
        <template id="ic-bag">{raw(ICONS.bagEmpty)}</template>
        <script src={`/assets/app.js?v=${ASSET_VER}`} defer />
        <script src={`/assets/ux.js?v=${ASSET_VER}`} defer />
      </body>
    </html>
  );
};

const ProductCard: FC<{ p: Card }> = ({ p }) => {
  const off = cardOpts.showDiscountBadge && p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const href = `/p/${encodeURIComponent(p.slug)}`;
  return (
    <div class="card">
      <a class="img" href={href} aria-label={p.name}>
        {off > 0 && <span class="flag">-{off}%</span>}
        {p.deliveryMode === "automatic" && <span class="flag fast">⚡ فوري</span>}
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" decoding="async" width={400} height={400} /> : <span>✦</span>}
      </a>
      <div class="body">
        <a class="name" href={href}>{p.name}</a>
        {p.ratingCount > 0 && <div class="stars">{"★".repeat(Math.round(p.rating))} <span class="hint" style="color:var(--fg)">({p.ratingCount})</span></div>}
        <div class="price">
          {p.hasOptions && <span class="hint" style="font-weight:400">يبدأ من</span>}
          <b><Sar v={p.price} /></b>
          {cardOpts.showCompareAt && p.compareAtPrice && p.compareAtPrice > p.price && <s><Sar v={p.compareAtPrice} /></s>}
        </div>
        {p.needsChoice ? (
          <a class="addbtn" href={href}>{raw(ICONS.bag)} {p.hasOptions ? "اختر الباقة" : "أضف للسلة"}</a>
        ) : (
          <button class="addbtn" type="button" data-add={p.id}>{raw(ICONS.bag)} أضف للسلة</button>
        )}
      </div>
    </div>
  );
};

const SecHead: FC<{ title: string; href?: string; arrows?: boolean }> = ({ title, href, arrows }) => (
  <div class="sec-head">
    <h2>{href ? <a href={href}>{title}</a> : title}</h2>
    {href && <a class="all" href={href}>عرض الكل ›</a>}
    {arrows && (
      <div class="arrows">
        <button class="arrow" type="button" data-dir="prev" aria-label="السابق">›</button>
        <button class="arrow" type="button" data-dir="next" aria-label="التالي">‹</button>
      </div>
    )}
  </div>
);

type Review = { id: string; productId: string | null; author: string; rating: number; body: string; verified: boolean; reply: string | null; createdAt: number };
type ReviewList = { items: Review[]; count: number; average: number };

const Stars: FC<{ n: number }> = ({ n }) => <span class="stars" aria-label={`${n} من 5`}>{"★".repeat(Math.round(n))}<span style="opacity:.3">{"★".repeat(5 - Math.round(n))}</span></span>;

const ReviewCard: FC<{ r: Review }> = ({ r }) => (
  <div class="review">
    <div class="rv-head">
      <span class="avatar">{r.author.trim().charAt(0)}</span>
      <div>
        <b>{r.author}</b>
        <div><Stars n={r.rating} /></div>
      </div>
      <span class="quote">❞</span>
    </div>
    {r.body && <p>{r.body}</p>}
    {r.verified && <span class="hint">✔ مشتري موثّق</span>}
    {r.reply && <div class="rv-reply"><b>رد المتجر:</b> {r.reply}</div>}
  </div>
);

const Rail: FC<{ items: Card[] }> = ({ items }) => <div class="rail">{items.map((p) => <ProductCard p={p} />)}</div>;
const Grid: FC<{ items: Card[] }> = ({ items }) =>
  items.length ? <div class="grid">{items.map((p) => <ProductCard p={p} />)}</div> : <div class="empty">لا توجد منتجات حاليًا</div>;

// ─── Security headers ────────────────────────────────────────────────────────

app.use("*", async (c, next) => {
  await next();
  c.res.headers.set("x-content-type-options", "nosniff");
  c.res.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  c.res.headers.set("x-frame-options", "SAMEORIGIN");
  c.res.headers.set("strict-transport-security", "max-age=31536000");
  if (c.res.headers.get("content-type")?.includes("text/html") && !c.res.headers.has("cache-control")) c.res.headers.set("cache-control", "no-cache");
});

// ─── Anonymous HTML page cache (catalogue pages only; never account/cart/login) ───
const CACHEABLE_PAGE = /^\/($|c\/|p\/|search$|reviews$|pages\/)/;
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);
  if (c.req.method !== "GET" || !CACHEABLE_PAGE.test(url.pathname)) return next();
  const key = `html:${url.pathname}${url.search}`;
  const hit = memoGet<{ body: string; status: number }>(key);
  if (hit) return c.html(hit.body, hit.status as 200, { "x-cache": "HIT" });
  await next();
  if (c.res.status === 200 && c.res.headers.get("content-type")?.includes("text/html")) {
    const body = await c.res.clone().text();
    memoSet(key, { body, status: 200 });
  }
});

// ─── Static & proxy routes ───────────────────────────────────────────────────

/** Uploaded images (logo, category images) — immutable, versioned ids. */
app.get("/media/:id", async (c) => {
  const res = await c.env.API.fetch(new Request(`https://api.internal/v1/store/media/${encodeURIComponent(c.req.param("id"))}`));
  return new Response(res.body, res);
});

app.get("/assets/app.css", (c) => c.body(CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/app.js", (c) => c.body(JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/ux.css", (c) => c.body(UX_CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/ux.js", (c) => c.body(UX_JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/sw.js", (c) => c.body(SW, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" }));

/** Meta WhatsApp webhook → private API (signature is verified there on the raw body). */
app.on(["GET", "POST"], "/webhooks/whatsapp", async (c) => {
  const url = new URL(c.req.url);
  const res = await c.env.API.fetch(new Request(`https://api.internal/v1/webhooks/whatsapp${url.search}`, c.req.raw));
  return new Response(res.body, res); // mutable copy (security-header middleware runs after)
});

/** Same-origin proxy for browser API calls: only the public store API is reachable. */
app.all("/api/*", async (c) => {
  const url = new URL(c.req.url);
  const path = url.pathname.slice(4);
  if (!path.startsWith("/v1/store/")) return c.json({ error: { code: "not_found", message: "غير موجود" } }, 404);
  const res = await c.env.API.fetch(new Request(`https://api.internal${path}${url.search}`, c.req.raw));
  const out = new Response(res.body, res);
  out.headers.set("cache-control", "no-store");
  return out;
});

app.get("/manifest.webmanifest", async (c) => {
  const t = (await call<Boot>(c, "/bootstrap")).data.theme;
  return c.json(
    { name: t.storeName.ar, short_name: t.storeName.ar, lang: "ar", dir: "rtl", start_url: "/", display: "standalone", background_color: t.backgroundColor, theme_color: t.backgroundColor, icons: t.logoUrl ? [{ src: t.logoUrl, sizes: "512x512", purpose: "any" }] : [] },
    200,
    { "content-type": "application/manifest+json" },
  );
});

app.get("/robots.txt", (c) => c.text(`User-agent: *\nDisallow: /account\nDisallow: /login\nDisallow: /cart\nDisallow: /api/\nSitemap: ${origin(c)}/sitemap.xml\n`));

app.get("/sitemap.xml", async (c) => {
  const { data: b } = await call<Boot>(c, "/bootstrap");
  const products: Card[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data } = await call<{ items: Card[]; hasMore: boolean }>(c, `/products?perPage=60&page=${page}`);
    products.push(...data.items);
    if (!data.hasMore) break;
  }
  const o = origin(c);
  const urls = [`${o}/`, ...b.categories.map((x) => `${o}/c/${encodeURIComponent(x.slug)}`), ...b.footerPages.map((x) => `${o}/pages/${encodeURIComponent(x.slug)}`), ...products.map((p) => `${o}/p/${encodeURIComponent(p.slug)}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>`;
  return c.body(xml, 200, { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" });
});

// ─── Pages ───────────────────────────────────────────────────────────────────

app.get("/", async (c) => {
  const [{ data: b }, { data: home }, { data: reviews }] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    call<{ sections: { slug: string; name: string; items: Card[] }[]; latest: Card[] }>(c, "/home"),
    call<ReviewList>(c, "/reviews?limit=10&scope=store"),
  ]);
  const t = b.theme;
  const o = origin(c);
  const topCats = t.home.circles.length
    ? t.home.circles.map((ci) => { const cat = b.categories.find((x) => x.id === ci.categoryId); return cat ? { ...cat, name: ci.label || cat.name } : null; }).filter((x): x is Boot["categories"][number] => !!x)
    : b.categories.filter((x) => !x.parentId);
  const sections = t.home.categorySections && home.sections.length ? home.sections : [{ slug: "", name: "أحدث المنتجات", items: home.latest }];
  return c.html(
    <Layout boot={b} title={t.storeName.ar + (t.tagline ? ` | ${t.tagline}` : "")} description={t.tagline || t.footerText.slice(0, 160) || undefined} canonical={`${o}/`} image={t.logoUrl || null}
      jsonLd={{ "@context": "https://schema.org", "@type": "Organization", name: t.storeName.ar, url: o, logo: t.logoUrl || undefined }}>
      {t.home.showCategoryCircles && topCats.length > 0 && (
        <nav class="circles" aria-label="الأقسام">
          {topCats.map((x) => (
            <a class="circle" href={`/c/${encodeURIComponent(x.slug)}`}>
              <div class="ring">{x.imageUrl ? <img src={x.imageUrl} alt={x.name} loading="lazy" /> : <span>◆</span>}</div>
              {x.name}
            </a>
          ))}
        </nav>
      )}
      {sections.map((s) => (
        <section class="section">
          <SecHead title={s.name} href={s.slug ? `/c/${encodeURIComponent(s.slug)}` : "/search"} arrows={s.items.length > 4} />
          {s.items.length ? <Rail items={s.items} /> : <div class="empty">لا توجد منتجات حاليًا</div>}
        </section>
      ))}
      {reviews.count > 0 && (
        <section class="testimonials">
          <div class="t-head"><h2>تقييمات العملاء</h2><a href="/reviews">مشاهدة الكل ›</a></div>
          <div class="rail rv-rail">{reviews.items.map((r) => <ReviewCard r={r} />)}</div>
        </section>
      )}
    </Layout>,
  );
});

const SortBar: FC<{ action: string; q?: string; sort?: string }> = ({ action, q, sort }) => (
  <form class="toolbar" action={action}>
    {q !== undefined && <input class="field" style="max-width:360px" name="q" value={q} placeholder="ابحث…" />}
    <select name="sort" aria-label="الترتيب" onchange="this.form.submit()">
      {[["", "الترتيب الافتراضي"], ["best", "الأكثر مبيعًا"], ["new", "الأحدث"], ["price_asc", "السعر: من الأقل"], ["price_desc", "السعر: من الأعلى"], ["rating", "الأعلى تقييمًا"]].map(([v, l]) => (
        <option value={v} selected={sort === v}>{l}</option>
      ))}
    </select>
    <noscript><button class="btn ghost">تطبيق</button></noscript>
  </form>
);

const Pager: FC<{ base: string; page: number; hasMore: boolean }> = ({ base, page, hasMore }) =>
  page > 1 || hasMore ? (
    <div class="toolbar" style="justify-content:center">
      {page > 1 && <a class="btn ghost" href={`${base}&page=${page - 1}`}>السابق</a>}
      {hasMore && <a class="btn ghost" href={`${base}&page=${page + 1}`}>التالي</a>}
    </div>
  ) : null;

app.get("/c/:slug", async (c) => {
  const slug = c.req.param("slug");
  const sort = c.req.query("sort") ?? "";
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const [{ data: b }, cat, list] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    call<{ nameAr: string; description: string; seoTitle: string; seoDescription: string }>(c, `/categories/${encodeURIComponent(slug)}`),
    call<{ items: Card[]; hasMore: boolean }>(c, `/products?category=${encodeURIComponent(slug)}&sort=${sort}&page=${page}`),
  ]);
  if (cat.status === 404) return notFound(c, b);
  return c.html(
    <Layout boot={b} title={`${cat.data.seoTitle || cat.data.nameAr} | ${b.theme.storeName.ar}`} description={cat.data.seoDescription || cat.data.description || undefined} canonical={`${origin(c)}/c/${encodeURIComponent(slug)}${page > 1 ? `?page=${page}` : ""}`}>
      <h1 class="title">{cat.data.nameAr}</h1>
      {cat.data.description && <p style="opacity:.8;text-align:center">{cat.data.description}</p>}
      <SortBar action={`/c/${encodeURIComponent(slug)}`} sort={sort} />
      <Grid items={list.data.items} />
      <Pager base={`/c/${encodeURIComponent(slug)}?sort=${sort}`} page={page} hasMore={list.data.hasMore} />
    </Layout>,
  );
});

app.get("/search", async (c) => {
  const q = c.req.query("q") ?? "";
  const sort = c.req.query("sort") ?? "";
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const [{ data: b }, { data: list }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ items: Card[]; hasMore: boolean }>(c, `/products?q=${encodeURIComponent(q)}&sort=${sort}&page=${page}`)]);
  return c.html(
    <Layout boot={b} title={q ? `نتائج البحث: ${q}` : `جميع المنتجات | ${b.theme.storeName.ar}`} noindex={!!q} canonical={q ? undefined : `${origin(c)}/search`}>
      <h1 class="title">{q ? `نتائج البحث عن «${q}»` : "جميع المنتجات"}</h1>
      <SortBar action="/search" q={q} sort={sort} />
      <Grid items={list.items} />
      <Pager base={`/search?q=${encodeURIComponent(q)}&sort=${sort}`} page={page} hasMore={list.hasMore} />
    </Layout>,
  );
});

type ProductPage = Card & { optionName: string; options: { id: string; label: string; price: number; compareAtPrice: number | null }[]; inputFields: { id: string; label: string; required: boolean; placeholder?: string }[]; description: string; images: { url: string; alt?: string }[]; deliveryMode: string; seoTitle: string; seoDescription: string; categories: { slug: string; name: string }[]; similar: Card[] };

app.get("/p/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), call<ProductPage>(c, `/products/${encodeURIComponent(slug)}`)]);
  const reviews = res.status === 200 ? (await call<ReviewList>(c, `/reviews?productId=${res.data.id}&limit=20`)).data : { items: [], count: 0, average: 0 };
  if (res.status === 404) {
    const r = await call<{ to: string | null; code?: number }>(c, `/redirect?path=${encodeURIComponent(`/p/${slug}`)}`);
    if (r.data.to) return c.redirect(r.data.to, (r.data.code ?? 301) as 301);
    return notFound(c, b);
  }
  const p = res.data;
  const url = `${origin(c)}/p/${encodeURIComponent(p.slug)}`;
  const off = p.compareAtPrice && p.compareAtPrice > p.price && !p.options.length ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const firstPrice = p.options[0]?.price ?? p.price;
  const saved = off > 0 && p.compareAtPrice ? Math.round((p.compareAtPrice - p.price) * 100) / 100 : 0;
  return c.html(
    <Layout boot={b} title={`${p.seoTitle || p.name} | ${b.theme.storeName.ar}`} description={p.seoDescription || p.shortDescription || p.description.slice(0, 160)} canonical={url} image={p.images[0]?.url}
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: p.shortDescription || p.description.slice(0, 500),
        image: p.images.map((i) => i.url),
        sku: p.id,
        offers: { "@type": "Offer", price: p.price, priceCurrency: "SAR", availability: "https://schema.org/InStock", url },
        ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.ratingCount } } : {}),
      }}>
      <div class="crumbs"><a href="/">الرئيسية</a>{p.categories[0] && <> › <a href={`/c/${encodeURIComponent(p.categories[0].slug)}`}>{p.categories[0].name}</a></>}</div>
      <div class="product">
        <div class="gallery">
          {off > 0 && <span class="flag g-off">-{off}%</span>}
          <button class="g-share" type="button" aria-label="مشاركة">{raw(ICONS.share)}</button>
          <div class="slides">
            {p.images.length ? p.images.map((im, i) => <img src={im.url} alt={im.alt || p.name} width={800} height={800} loading={i === 0 ? "eager" : "lazy"} fetchpriority={i === 0 ? "high" : undefined} />) : <div class="ph">✦</div>}
          </div>
          {p.images.length > 1 && <div class="dots">{p.images.map((_, i) => <i class={i === 0 ? "on" : ""} />)}</div>}
          {p.images.length > 1 && <div class="thumbs">{p.images.map((im, i) => <img src={im.url} alt="" class={i === 0 ? "on" : ""} loading="lazy" />)}</div>}
        </div>
        <div class="info">
          <h1>{p.name}</h1>
          {p.ratingCount > 0 && <a class="rate-link" href="#reviews"><Stars n={p.rating} /> {p.rating.toFixed(1)} · {p.ratingCount} تقييم</a>}
          <div class="price-box">
            <span class="now"><Sar v={firstPrice} /></span>
            {p.compareAtPrice && p.compareAtPrice > p.price && !p.options.length && <s><Sar v={p.compareAtPrice} /></s>}
            {saved > 0 && <span class="save">وفّرت <Sar v={saved} /></span>}
          </div>
          <div class="hint">السعر شامل الضريبة</div>
          {p.shortDescription && <p style="margin:12px 0 0">{p.shortDescription}</p>}
          <div class="trust">
            <div><b>{p.deliveryMode === "automatic" ? "⚡" : "🕐"}</b>{p.deliveryMode === "automatic" ? "تسليم فوري بعد الدفع" : "يُسلَّم بعد مراجعة الطلب"}</div>
            <div><b>🔒</b>دفع آمن ومشفّر</div>
            {b.theme.whatsapp && <div><b>💬</b>دعم مباشر عبر واتساب</div>}
            {p.durationDays ? <div><b>📅</b>المدة: {p.durationDays} يوم</div> : <div><b>✔</b>بيانات التسليم في حسابك</div>}
          </div>
          <div class="stack" id="buybox">
            {p.options.length > 0 && (
              <fieldset class="opts">
                <legend>{p.optionName || "اختر الباقة"}</legend>
                <div class="opt-grid">
                  {p.options.map((o, i) => (
                    <label class="opt">
                      <input type="radio" name="opt" value={o.id} data-price={String(o.price)} checked={i === 0} />
                      <span>{o.label}</span>
                      <b><Sar v={o.price} /></b>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {p.inputFields.map((f) => (
              <label class="stack" style="gap:4px">
                <span class="hint">{f.label}{f.required ? " *" : ""}</span>
                <input class="field" data-field={f.id} data-label={f.label} required={f.required} placeholder={f.placeholder ?? ""} dir="auto" />
              </label>
            ))}
            <div class="buy-row">
              <div class="qty" aria-label="الكمية"><button type="button" id="qty-plus" aria-label="زيادة">+</button><span id="qty">1</span><button type="button" id="qty-minus" aria-label="نقص">−</button></div>
              <button class="btn" type="button" data-add={p.id} data-main="1">{raw(ICONS.bag)} أضف للسلة</button>
            </div>
            <button class="btn ghost" type="button" data-add={p.id} data-main="1" data-buy="1">اشترِ الآن</button>
            {b.theme.whatsapp && <a class="btn wa" href={waLink(b.theme.whatsapp, `مرحبًا، أستفسر عن: ${p.name}\n${url}`)} target="_blank" rel="noopener">{raw(ICONS.whatsapp)} استفسار عبر واتساب</a>}
          </div>
          {p.description && (
            <div class="desc-wrap">
              <h3>تفاصيل المنتج</h3>
              <div class="desc">{p.description}</div>
              <div class="fade" />
              <button class="more" type="button">اقرأ المزيد</button>
            </div>
          )}
        </div>
      </div>
      <div class="buybar" aria-hidden="true">
        <div class="p"><span class="hint">{p.options.length ? "الباقة المختارة" : "السعر"}</span><b><Sar v={firstPrice} /></b></div>
        <button class="btn" type="button">{raw(ICONS.bag)} أضف للسلة</button>
      </div>
      {p.images.length > 0 && (
        <div class="lightbox" role="dialog" aria-label="عرض الصور">
          <button class="x" type="button" aria-label="إغلاق">✕</button>
          <div class="slides">{p.images.map((im) => <img src={im.url} alt={im.alt || p.name} loading="lazy" />)}</div>
        </div>
      )}
      <section class="section" id="reviews">
        <h2 style="text-align:center">آراء العملاء {reviews.count > 0 && <span class="hint" style="font-weight:400">({reviews.average.toFixed(1)} من 5 · {reviews.count} تقييم)</span>}</h2>
        {reviews.count > 0 ? <div class="rv-grid">{reviews.items.map((r) => <ReviewCard r={r} />)}</div> : <p class="hint" style="text-align:center">لا توجد تقييمات بعد. التقييم متاح لمن اشترى المنتج بعد استلام طلبه.</p>}
      </section>
      {p.similar.length > 0 && (
        <section class="section">
          <SecHead title="منتجات مشابهة" arrows={p.similar.length > 4} />
          <Rail items={p.similar} />
        </section>
      )}
    </Layout>,
  );
});

app.get("/pages/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ title: string; content: string; seoTitle: string; seoDescription: string }>(c, `/pages/${encodeURIComponent(slug)}`)]);
  if (res.status === 404) return notFound(c, b);
  const pg = res.data;
  return c.html(
    <Layout boot={b} title={`${pg.seoTitle || pg.title} | ${b.theme.storeName.ar}`} description={pg.seoDescription || undefined} canonical={`${origin(c)}/pages/${encodeURIComponent(slug)}`}>
      <h1 class="title">{pg.title}</h1>
      <div class="page-content">{pg.content.replace(/^#+\s*/gm, "")}</div>
    </Layout>,
  );
});

app.get("/cart", async (c) => {
  const { data: b } = await call<Boot>(c, "/bootstrap");
  return c.html(
    <Layout boot={b} title={`السلة | ${b.theme.storeName.ar}`} noindex>
      <h1 class="title">سلة التسوق</h1>
      <div class="steps"><span class="on"><i>1</i>السلة</span><span>›</span><span><i>2</i>تسجيل الدخول</span><span>›</span><span><i>3</i>الدفع</span></div>
      <div id="cart"><div class="cart-wrap"><div>{[1, 2].map(() => <div class="skel" style="height:86px;margin-bottom:10px" />)}</div><div class="skel" style="height:240px" /></div></div>
    </Layout>,
  );
});

/** Simulated gateway page (staging only; the API refuses it in production). */
app.get("/checkout/test-pay", async (c) => {
  const ref = c.req.query("ref") ?? "";
  const [{ data: b }, r] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ amount: number; paid: boolean }>(c, `/test-pay/${encodeURIComponent(ref)}`)]);
  if (r.status !== 200) return notFound(c, b);
  return c.html(
    <Layout boot={b} title="بوابة دفع تجريبية" noindex>
      <div class="panel" style="text-align:center">
        <h1>بوابة دفع تجريبية</h1>
        <p class="notice">هذه صفحة محاكاة لبيئة التجربة فقط، ولا تُخصم أي مبالغ. في الإنتاج يُحوَّل العميل لصفحة دفع Zero (00pays).</p>
        <p style="font-size:26px;font-weight:800;color:var(--primary)"><Sar v={r.data.amount} /></p>
        {r.data.paid ? <p>تم الدفع مسبقًا</p> : <button class="btn" id="testpay" data-ref={ref} style="width:100%">ادفع (تجربة)</button>}
      </div>
    </Layout>,
  );
});

app.get("/login", async (c) => {
  const [{ data: b }, { data: methods }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ whatsappInbound: boolean }>(c, "/auth/methods")]);
  const smsForm = (
    <form id="login" class="stack">
      <input class="field" id="phone" type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" required autocomplete="tel" />
      <button type="button" class={methods.whatsappInbound ? "btn ghost" : "btn"} id="send">أرسل الرمز</button>
      <div id="step2" class="stack" hidden>
        <div class="hint">أُرسل الرمز عبر: <b id="sentvia" /></div>
        <div id="dev" class="notice" hidden />
        <input class="field" id="code" inputmode="numeric" maxlength={6} dir="ltr" placeholder="رمز التحقق" autocomplete="one-time-code" style="text-align:center;letter-spacing:.4em;font-size:20px" />
        <input class="field" id="name" placeholder="الاسم (اختياري للحسابات الجديدة)" />
        <button class="btn">تأكيد الدخول</button>
        {!methods.whatsappInbound && <button type="button" class="btn ghost" id="viasms">لم يصلك؟ أرسل برسالة نصية</button>}
      </div>
      <div class="err" id="err" />
    </form>
  );
  return c.html(
    <Layout boot={b} title={`تسجيل الدخول | ${b.theme.storeName.ar}`} noindex>
      <div class="panel">
        <h1>تسجيل الدخول</h1>
        {methods.whatsappInbound ? (
          <>
            <p class="hint">أسرع طريقة: أرسل رسالة جاهزة من واتساب برقمك، وسيُنشأ حسابك تلقائيًا إن كنت جديدًا.</p>
            <div id="walogin" class="stack">
              <a class="btn wa" id="wa-btn" href="#" target="_blank" rel="noopener" aria-disabled="true">{raw(ICONS.whatsapp)} الدخول عبر واتساب</a>
              <div id="wa-wait" class="notice" hidden>بانتظار رسالتك على واتساب… اضغط «إرسال» في واتساب ثم ارجع لهذه الصفحة.</div>
              <div class="err" id="wa-err" />
            </div>
            <details style="margin-top:14px">
              <summary class="hint" style="cursor:pointer">أو استلم رمز التحقق برسالة نصية</summary>
              <div style="margin-top:10px">{smsForm}</div>
            </details>
          </>
        ) : (
          <>
            <p class="hint">أدخل رقم جوالك وسيصلك رمز تحقق. يُنشأ حسابك تلقائيًا إن كنت جديدًا.</p>
            {smsForm}
          </>
        )}
      </div>
    </Layout>,
  );
});

type Me = { name: string | null; phone: string; email: string | null; wallet: number; points: number; referralCode: string; marketingWhatsapp: boolean; marketingSms: boolean; marketingEmail: boolean };

app.get("/account", async (c) => {
  const [{ data: b }, meRes] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    c.env.API.fetch(new Request("https://api.internal/v1/store/auth/me", { headers: { cookie: c.req.header("cookie") ?? "" } })),
  ]);
  if (meRes.status === 401) return c.redirect("/login?next=/account");
  const me = (await meRes.json()) as Me;
  const orders = (await (await c.env.API.fetch(new Request("https://api.internal/v1/store/orders", { headers: { cookie: c.req.header("cookie") ?? "" } }))).json()) as { number: number; status: string; statusLabel: string; total: number; items: { name: string }[] }[];
  return c.html(
    <Layout boot={b} title={`حسابي | ${b.theme.storeName.ar}`} noindex>
      <div class="panel" style="max-width:640px">
        <h1>أهلًا {me.name ?? ""}</h1>
        <p class="hint" dir="ltr" style="text-align:right">{me.phone}</p>
        <div class="meta"><span class="tag">الرصيد: <Sar v={me.wallet} /></span><span class="tag">النقاط: {me.points}</span><span class="tag">رمز الإحالة: {me.referralCode}</span></div>
        <h2 id="orders" style="font-size:18px">طلباتي</h2>
        <div class="olist">
          {orders.length === 0 && <p class="hint">لا توجد طلبات بعد</p>}
          {orders.map((o) => (
            <a href={`/account/orders/${o.number}`}>
              <span>#{o.number} · {o.items.map((i) => i.name).join("، ").slice(0, 60)}</span>
              <span><span class={`status ${o.status}`}>{o.statusLabel}</span></span>
            </a>
          ))}
        </div>
        <form id="account" class="stack">
          <input class="field" name="name" value={me.name ?? ""} placeholder="الاسم" />
          <input class="field" name="email" type="email" dir="ltr" value={me.email ?? ""} placeholder="البريد الإلكتروني (اختياري)" />
          <b>استقبال العروض والتخفيضات</b>
          <label><input type="checkbox" name="mw" checked={me.marketingWhatsapp} /> عبر واتساب</label>
          <label><input type="checkbox" name="ms" checked={me.marketingSms} /> عبر رسائل SMS</label>
          <label><input type="checkbox" name="me" checked={me.marketingEmail} /> عبر البريد</label>
          <button class="btn">حفظ</button>
          <div class="hint" id="saved" />
        </form>
        <p><button class="btn ghost" data-logout>تسجيل الخروج</button></p>
      </div>
    </Layout>,
  );
});

type OrderView = { number: number; status: string; statusLabel: string; total: number; discount: number; couponCode: string | null; vat: number; createdAt: number; payUrl: string | null; items: { id: string; productId: string; name: string; image: string | null; optionLabel: string | null; fields: { label: string; value: string }[]; qty: number; unitPrice: number; total: number; deliveryMode: string; delivered: string[] }[] };

app.get("/account/orders/:number", async (c) => {
  const num = c.req.param("number");
  const [{ data: b }, res] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    c.env.API.fetch(new Request(`https://api.internal/v1/store/orders/${encodeURIComponent(num)}`, { headers: { cookie: c.req.header("cookie") ?? "", "cf-connecting-ip": c.req.header("cf-connecting-ip") ?? "" } })),
  ]);
  if (res.status === 401) return c.redirect(`/login?next=/account/orders/${encodeURIComponent(num)}`);
  if (res.status !== 200) return notFound(c, b);
  const o = (await res.json()) as OrderView;
  const waiting = o.status === "pending_payment" || o.status === "paid" || o.status === "processing";
  return c.html(
    <Layout boot={b} title={`طلب #${o.number}`} noindex>
      <div class="panel" style="max-width:720px" {...(waiting ? { "data-order-poll": String(o.number), "data-status": o.status } : {})}>
        <h1>طلب #{o.number} <span class={`status ${o.status}`}>{o.statusLabel}</span></h1>
        {o.status === "pending_payment" && (
          <div class="notice">
            بانتظار إتمام الدفع. إن لم تُفتح صفحة الدفع، اضغط الزر أدناه. تتحدث هذه الصفحة تلقائيًا بعد الدفع.
            {o.payUrl && <p><a class="btn" href={o.payUrl} target="_blank" rel="noopener">ادفع الآن</a></p>}
          </div>
        )}
        {o.status === "processing" && <div class="notice">تم استلام الدفع ✓ وطلبك قيد التجهيز، ستظهر بيانات التسليم هنا فور جاهزيتها.</div>}
        {o.items.map((i) => (
          <div class="cart-line" style="flex-wrap:wrap">
            {i.image ? <img src={i.image} alt="" /> : <div class="ph" />}
            <div class="grow">
              <div class="nm">{i.name}</div>
              {i.optionLabel && <div class="hint">{i.optionLabel}</div>}
              {i.fields.map((f) => <div class="hint" dir="auto">{f.label}: {f.value}</div>)}
              <div class="hint">{i.qty} × <Sar v={i.unitPrice} /></div>
            </div>
            {i.delivered.length > 0 && (
              <div style="flex-basis:100%">
                {i.delivered.map((d) => (
                  <div class="code-box"><pre>{d}</pre><button class="copy" type="button" data-copy>نسخ</button></div>
                ))}
              </div>
            )}
          </div>
        ))}
        {o.status === "delivered" && (
          <form id="review-form" class="summary" data-order={String(o.number)} data-items={JSON.stringify(o.items.map((i) => ({ id: i.productId, name: i.name })))}>
            <b>⭐ رأيك يهمنا</b>
            <p class="hint">قيّم طلبك وساعد غيرك يختار بثقة.</p>
            <div id="rv-fields" />
            <div class="err" id="rv-msg" />
            <button class="btn">إرسال التقييم</button>
          </form>
        )}
        <div class="summary">
          {o.discount > 0 && <div class="row"><span>الخصم{o.couponCode ? ` (${o.couponCode})` : ""}</span><span>−<Sar v={o.discount} /></span></div>}
          {o.vat > 0 && <div class="row hint"><span>منها ضريبة القيمة المضافة</span><span><Sar v={o.vat} /></span></div>}
          <div class="row total"><span>الإجمالي</span><span style="color:var(--primary)"><Sar v={o.total} /></span></div>
        </div>
        <p><a class="btn ghost" href="/account">طلباتي</a></p>
      </div>
    </Layout>,
  );
});

app.get("/reviews", async (c) => {
  const [{ data: b }, { data: rv }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<ReviewList>(c, "/reviews?limit=50&scope=store")]);
  return c.html(
    <Layout boot={b} title={`تقييمات العملاء | ${b.theme.storeName.ar}`} canonical={`${origin(c)}/reviews`}>
      <h1 class="title">تقييمات العملاء</h1>
      {rv.count > 0 && <p style="text-align:center"><Stars n={rv.average} /> {rv.average.toFixed(1)} من 5 · {rv.count} تقييم</p>}
      {rv.count > 0 ? <div class="rv-grid">{rv.items.map((r) => <ReviewCard r={r} />)}</div> : <div class="empty">لا توجد تقييمات بعد</div>}
    </Layout>,
  );
});

/** Abandoned-cart recovery link: restores the saved cart (+ coupon) into the browser, then opens the cart. */
app.get("/r/:token", async (c) => {
  const r = await call<{ items: unknown[]; coupon: string | null }>(c, `/cart/recover/${encodeURIComponent(c.req.param("token"))}`);
  if (r.status !== 200 || !r.data.items.length) return c.redirect("/cart");
  const js = `localStorage.setItem('yk_cart',${JSON.stringify(JSON.stringify(r.data.items))});${r.data.coupon ? `localStorage.setItem('yk_coupon',${JSON.stringify(r.data.coupon)});` : ""}location.replace('/cart');`;
  return c.html(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex"></head><body style="background:#141416;color:#eee;font-family:system-ui;text-align:center;padding:60px">جارٍ استعادة سلتك…<script>${js.replace(/</g, "\\u003c")}</script></body></html>`);
});

app.get("/offline", (c) => c.html(<html lang="ar" dir="rtl"><body style="font-family:system-ui;text-align:center;padding:60px;background:#141416;color:#eee">لا يوجد اتصال بالإنترنت حاليًا</body></html>));

async function notFound(c: C, b?: Boot) {
  const boot = b ?? (await call<Boot>(c, "/bootstrap")).data;
  return c.html(
    <Layout boot={boot} title="الصفحة غير موجودة" noindex>
      <div class="empty"><h1>الصفحة غير موجودة</h1><p><a class="btn" href="/">العودة للرئيسية</a></p></div>
    </Layout>,
    404,
  );
}

/** Unknown paths: honour legacy redirects (old RMZ/Salla URLs) before 404. */
app.notFound(async (c) => {
  const path = new URL(c.req.url).pathname;
  const r = await call<{ to: string | null; code?: number }>(c, `/redirect?path=${encodeURIComponent(decodeURIComponent(path))}`);
  if (r.data.to) return c.redirect(r.data.to, (r.data.code ?? 301) as 301);
  return notFound(c);
});

export default app;
