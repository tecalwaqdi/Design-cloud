import { Hono, type Context } from "hono";
import { raw } from "hono/html";
import type { Child, FC } from "hono/jsx";
import type { ThemeSettings } from "@yuki/shared";
import { CSS, JS, SW, WA_ICON } from "./assets";

interface Env {
  API: Fetcher;
}

type Card = { id: string; slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null; rating: number; ratingCount: number; type: string; durationDays: number | null; shortDescription: string };
type Boot = { theme: ThemeSettings; categories: { id: string; slug: string; name: string; imageUrl: string; parentId: string | null }[] };

const app = new Hono<{ Bindings: Env }>();
const ASSET_VER = "2";

/** Internal call to the API worker via service binding (no public network hop). */
async function call<T>(c: Context<{ Bindings: Env }>, path: string): Promise<{ status: number; data: T }> {
  const res = await c.env.API.fetch(new Request(`https://api.internal/v1/store${path}`, { headers: { "cf-connecting-ip": c.req.header("cf-connecting-ip") ?? "" } }));
  return { status: res.status, data: (await res.json()) as T };
}

const sar = (v: number) => `${v.toLocaleString("en-US", { maximumFractionDigits: 2 })} ر.س`;
const origin = (c: Context) => new URL(c.req.url).origin;

// ─── Layout ──────────────────────────────────────────────────────────────────

const Layout: FC<{ boot: Boot; title: string; description?: string; canonical?: string; image?: string | null; active?: string; jsonLd?: object; children?: Child; noindex?: boolean }> = (p) => {
  const t = p.boot.theme;
  const name = t.storeName.ar;
  const fontParam = encodeURIComponent(t.fontFamily).replace(/%20/g, "+");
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
        <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${fontParam}:wght@400;500;600;700;800&display=swap`} />
        <link rel="stylesheet" href={`/assets/app.css?v=${ASSET_VER}`} />
        <style>{raw(`:root{--primary:${t.primaryColor};--accent:${t.accentColor};--bg:${t.backgroundColor};--fg:${t.textColor};--card:color-mix(in srgb,${t.textColor} 6%,${t.backgroundColor});--line:color-mix(in srgb,${t.textColor} 14%,transparent);--font:'${t.fontFamily.replace(/'/g, "")}'}`)}</style>
        {p.jsonLd && <script type="application/ld+json">{raw(JSON.stringify(p.jsonLd).replace(/</g, "\\u003c"))}</script>}
      </head>
      <body>
        {t.announcement.enabled && t.announcement.text && (
          <div class="announce">{t.announcement.link ? <a href={t.announcement.link}>{t.announcement.text}</a> : t.announcement.text}</div>
        )}
        <header class="site">
          <div class="container">
            <div class="bar">
              <a class="logo" href="/">
                {t.logoUrl ? <img src={t.logoUrl} alt={name} /> : null}
                <span>{name}</span>
              </a>
              <form class="search" action="/search" role="search">
                <input id="q" name="q" type="search" placeholder="ابحث عن منتج…" autocomplete="off" aria-label="بحث" />
                <div id="suggest" class="suggest" />
              </form>
              <div class="nav-actions">
                <a class="icon-btn" href="/account" aria-label="حسابي">حسابي</a>
              </div>
            </div>
            {p.boot.categories.length > 0 && (
              <nav class="cats" aria-label="الأقسام">
                {p.boot.categories.filter((x) => !x.parentId).map((x) => (
                  <a href={`/c/${encodeURIComponent(x.slug)}`} class={p.active === x.slug ? "active" : ""}>{x.name}</a>
                ))}
              </nav>
            )}
          </div>
        </header>
        <main class="container">{p.children}</main>
        <footer class="site">
          <div class="container cols">
            <div>
              <b>{name}</b>
              {t.footerText && <p style="white-space:pre-line">{t.footerText}</p>}
            </div>
            <div>
              <b>روابط</b>
              <p><a href="/search">كل المنتجات</a><br /><a href="/account">حسابي</a></p>
            </div>
            <div>© {new Date().getFullYear()} {name}</div>
          </div>
        </footer>
        {t.whatsapp && (
          <a class="wa-float" href={`https://wa.me/${t.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">{raw(WA_ICON)}</a>
        )}
        <script src={`/assets/app.js?v=${ASSET_VER}`} defer />
      </body>
    </html>
  );
};

const ProductCard: FC<{ p: Card }> = ({ p }) => {
  const off = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  return (
    <a class="card" href={`/p/${encodeURIComponent(p.slug)}`}>
      <div class="img">{p.image ? <img src={p.image} alt={p.name} loading="lazy" width={400} height={400} /> : "✦"}</div>
      <div class="body">
        <div class="name">{p.name}</div>
        {p.ratingCount > 0 && <div class="stars">{"★".repeat(Math.round(p.rating))} <span style="opacity:.7">({p.ratingCount})</span></div>}
        <div class="price">
          <b>{sar(p.price)}</b>
          {p.compareAtPrice && <s>{sar(p.compareAtPrice)}</s>}
          {off > 0 && <span class="tag off">-{off}%</span>}
        </div>
      </div>
    </a>
  );
};

const Grid: FC<{ items: Card[] }> = ({ items }) =>
  items.length ? <div class="grid">{items.map((p) => <ProductCard p={p} />)}</div> : <div class="empty">لا توجد منتجات حاليًا</div>;

// ─── Security headers ───
app.use("*", async (c, next) => {
  await next();
  c.res.headers.set("x-content-type-options", "nosniff");
  c.res.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  c.res.headers.set("x-frame-options", "SAMEORIGIN");
  if (c.res.headers.get("content-type")?.includes("text/html") && !c.res.headers.has("cache-control")) c.res.headers.set("cache-control", "no-cache");
});

// ─── Static & proxy routes ───────────────────────────────────────────────────

app.get("/assets/app.css", (c) => c.body(CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/app.js", (c) => c.body(JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/sw.js", (c) => c.body(SW, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" }));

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
  const { data: b } = await call<Boot>(c, "/bootstrap");
  const t = b.theme;
  return c.json(
    {
      name: t.storeName.ar,
      short_name: t.storeName.ar,
      lang: "ar",
      dir: "rtl",
      start_url: "/",
      display: "standalone",
      background_color: t.backgroundColor,
      theme_color: t.primaryColor,
      icons: t.logoUrl ? [{ src: t.logoUrl, sizes: "512x512", purpose: "any" }] : [],
    },
    200,
    { "content-type": "application/manifest+json" },
  );
});

app.get("/robots.txt", (c) => c.text(`User-agent: *\nDisallow: /account\nDisallow: /login\nDisallow: /api/\nSitemap: ${origin(c)}/sitemap.xml\n`));

app.get("/sitemap.xml", async (c) => {
  const [{ data: b }, products] = await Promise.all([call<Boot>(c, "/bootstrap"), (async () => {
    const all: Card[] = [];
    for (let page = 1; page <= 20; page++) {
      const { data } = await call<{ items: Card[]; hasMore: boolean }>(c, `/products?perPage=60&page=${page}`);
      all.push(...data.items);
      if (!data.hasMore) break;
    }
    return all;
  })()]);
  const o = origin(c);
  const urls = [`${o}/`, ...b.categories.map((x) => `${o}/c/${encodeURIComponent(x.slug)}`), ...products.map((p) => `${o}/p/${encodeURIComponent(p.slug)}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>`;
  return c.body(xml, 200, { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" });
});

// ─── Pages ───────────────────────────────────────────────────────────────────

app.get("/", async (c) => {
  const [{ data: b }, { data: home }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ latest: Card[]; bestSellers: Card[] }>(c, "/home")]);
  const t = b.theme;
  const o = origin(c);
  return c.html(
    <Layout boot={b} title={t.storeName.ar + (t.tagline ? ` | ${t.tagline}` : "")} description={t.tagline || undefined} canonical={`${o}/`} image={t.logoUrl || null}
      jsonLd={{ "@context": "https://schema.org", "@type": "Organization", name: t.storeName.ar, url: o, logo: t.logoUrl || undefined }}>
      <section class="hero">
        <h1>{t.storeName.ar}</h1>
        <p>{t.tagline || "اشتراكات وخدمات رقمية بتسليم سريع"}</p>
      </section>
      {b.categories.length > 0 && (
        <>
          <h2 class="section">الأقسام</h2>
          <div class="grid">
            {b.categories.filter((x) => !x.parentId).map((x) => (
              <a class="card" href={`/c/${encodeURIComponent(x.slug)}`}>
                <div class="img">{x.imageUrl ? <img src={x.imageUrl} alt={x.name} loading="lazy" /> : "◆"}</div>
                <div class="body"><div class="name">{x.name}</div></div>
              </a>
            ))}
          </div>
        </>
      )}
      <h2 class="section">أحدث المنتجات <a href="/search">عرض الكل</a></h2>
      <Grid items={home.latest} />
      {home.bestSellers.some((p) => p.ratingCount > 0) && (
        <>
          <h2 class="section">الأكثر مبيعًا</h2>
          <Grid items={home.bestSellers} />
        </>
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
  const o = origin(c);
  return c.html(
    <Layout boot={b} active={slug} title={`${cat.data.seoTitle || cat.data.nameAr} | ${b.theme.storeName.ar}`} description={cat.data.seoDescription || cat.data.description || undefined} canonical={`${o}/c/${encodeURIComponent(slug)}${page > 1 ? `?page=${page}` : ""}`}>
      <div class="crumbs"><a href="/">الرئيسية</a> / {cat.data.nameAr}</div>
      <h1>{cat.data.nameAr}</h1>
      {cat.data.description && <p style="opacity:.8">{cat.data.description}</p>}
      <SortBar action={`/c/${encodeURIComponent(slug)}`} sort={sort} />
      <Grid items={list.data.items} />
      <Pager base={`/c/${encodeURIComponent(slug)}?sort=${sort}`} page={page} hasMore={list.data.hasMore} />
    </Layout>,
  );
});

const Pager: FC<{ base: string; page: number; hasMore: boolean }> = ({ base, page, hasMore }) =>
  page > 1 || hasMore ? (
    <div class="toolbar" style="justify-content:center">
      {page > 1 && <a class="btn ghost" href={`${base}&page=${page - 1}`}>السابق</a>}
      {hasMore && <a class="btn ghost" href={`${base}&page=${page + 1}`}>التالي</a>}
    </div>
  ) : null;

app.get("/search", async (c) => {
  const q = c.req.query("q") ?? "";
  const sort = c.req.query("sort") ?? "";
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const [{ data: b }, { data: list }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<{ items: Card[]; hasMore: boolean }>(c, `/products?q=${encodeURIComponent(q)}&sort=${sort}&page=${page}`)]);
  return c.html(
    <Layout boot={b} title={q ? `نتائج البحث: ${q}` : `كل المنتجات | ${b.theme.storeName.ar}`} noindex={!!q} canonical={q ? undefined : `${origin(c)}/search`}>
      <h1>{q ? `نتائج البحث عن «${q}»` : "كل المنتجات"}</h1>
      <SortBar action="/search" q={q} sort={sort} />
      <Grid items={list.items} />
      <Pager base={`/search?q=${encodeURIComponent(q)}&sort=${sort}`} page={page} hasMore={list.hasMore} />
    </Layout>,
  );
});

type ProductPage = Card & { description: string; images: { url: string; alt?: string }[]; deliveryMode: string; seoTitle: string; seoDescription: string; categories: { slug: string; name: string }[]; similar: Card[] };

app.get("/p/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), call<ProductPage>(c, `/products/${encodeURIComponent(slug)}`)]);
  if (res.status === 404) {
    const r = await call<{ to: string | null; code?: number }>(c, `/redirect?path=${encodeURIComponent(`/p/${slug}`)}`);
    if (r.data.to) return c.redirect(r.data.to, (r.data.code ?? 301) as 301);
    return notFound(c, b);
  }
  const p = res.data;
  const o = origin(c);
  const url = `${o}/p/${encodeURIComponent(p.slug)}`;
  const off = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const waText = encodeURIComponent(`مرحبًا، أستفسر عن: ${p.name}\n${url}`);
  return c.html(
    <Layout boot={b} active={p.categories[0]?.slug} title={`${p.seoTitle || p.name} | ${b.theme.storeName.ar}`} description={p.seoDescription || p.shortDescription || p.description.slice(0, 160)} canonical={url} image={p.images[0]?.url}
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
      <div class="crumbs"><a href="/">الرئيسية</a>{p.categories[0] && <> / <a href={`/c/${encodeURIComponent(p.categories[0].slug)}`}>{p.categories[0].name}</a></>} / {p.name}</div>
      <div class="product">
        <div class="gallery">
          <div class="main">{p.images[0] ? <img src={p.images[0].url} alt={p.images[0].alt || p.name} width={800} height={800} /> : "✦"}</div>
          {p.images.length > 1 && <div class="thumbs">{p.images.map((im, i) => <img src={im.url} alt={im.alt || p.name} class={i === 0 ? "on" : ""} loading="lazy" />)}</div>}
        </div>
        <div class="info">
          <h1>{p.name}</h1>
          {p.ratingCount > 0 && <div class="stars">{"★".repeat(Math.round(p.rating))} <span style="opacity:.7">{p.rating.toFixed(1)} ({p.ratingCount} تقييم)</span></div>}
          <div class="price"><b>{sar(p.price)}</b>{p.compareAtPrice && <s>{sar(p.compareAtPrice)}</s>}{off > 0 && <span class="tag off">وفّر {off}%</span>}</div>
          <div class="hint">السعر شامل الضريبة</div>
          <div class="meta">
            {p.deliveryMode === "automatic" && <span class="tag">⚡ تسليم فوري بعد الدفع</span>}
            {p.deliveryMode === "manual" && <span class="tag">🕐 يُسلَّم بعد مراجعة الطلب</span>}
            {p.durationDays && <span class="tag">المدة: {p.durationDays} يوم</span>}
          </div>
          {p.shortDescription && <p>{p.shortDescription}</p>}
          <div class="notice">إتمام الشراء والدفع الإلكتروني يُفعَّلان في المرحلة القادمة. للطلب الآن تواصل معنا.</div>
          <div class="stack">
            <button class="btn" disabled>أضف للسلة (قريبًا)</button>
            {b.theme.whatsapp && <a class="btn wa" href={`https://wa.me/${b.theme.whatsapp.replace(/\D/g, "")}?text=${waText}`} target="_blank" rel="noopener">اطلب عبر واتساب</a>}
          </div>
          {p.description && <div class="desc">{p.description}</div>}
        </div>
      </div>
      {p.similar.length > 0 && (
        <>
          <h2 class="section">منتجات مشابهة</h2>
          <Grid items={p.similar} />
        </>
      )}
    </Layout>,
  );
});

app.get("/login", async (c) => {
  const { data: b } = await call<Boot>(c, "/bootstrap");
  return c.html(
    <Layout boot={b} title={`تسجيل الدخول | ${b.theme.storeName.ar}`} noindex>
      <div class="panel">
        <h1>تسجيل الدخول</h1>
        <p class="hint">أدخل رقم جوالك وسيصلك رمز تحقق. يُنشأ حسابك تلقائيًا إن كنت جديدًا.</p>
        <form id="login" class="stack">
          <input class="field" id="phone" type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" required autocomplete="tel" />
          <button type="button" class="btn" id="send">أرسل الرمز</button>
          <div id="step2" class="stack" hidden>
            <div class="hint">أُرسل الرمز عبر: <b id="sentvia" /></div>
            <div id="dev" class="notice" hidden />
            <input class="field" id="code" inputmode="numeric" maxlength={6} dir="ltr" placeholder="رمز التحقق" autocomplete="one-time-code" style="text-align:center;letter-spacing:.4em;font-size:20px" />
            <input class="field" id="name" placeholder="الاسم (اختياري للحسابات الجديدة)" />
            <button class="btn">تأكيد الدخول</button>
            <button type="button" class="btn ghost" id="viasms">لم يصلك؟ أرسل برسالة نصية</button>
          </div>
          <div class="err" id="err" />
        </form>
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
  return c.html(
    <Layout boot={b} title={`حسابي | ${b.theme.storeName.ar}`} noindex>
      <div class="panel" style="max-width:640px">
        <h1>أهلًا {me.name ?? ""}</h1>
        <p class="hint" dir="ltr" style="text-align:right">{me.phone}</p>
        <div class="meta"><span class="tag">الرصيد: {sar(me.wallet)}</span><span class="tag">النقاط: {me.points}</span><span class="tag">رمز الإحالة: {me.referralCode}</span></div>
        <div class="notice">الطلبات والفواتير والاشتراكات تظهر هنا بعد تفعيل الشراء (المرحلة القادمة).</div>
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
        <p><button class="btn ghost" id="logout">تسجيل الخروج</button></p>
      </div>
    </Layout>,
  );
});

app.get("/offline", async (c) => c.html(<html lang="ar" dir="rtl"><body style="font-family:system-ui;text-align:center;padding:60px">لا يوجد اتصال بالإنترنت حاليًا</body></html>));

async function notFound(c: Context<{ Bindings: Env }>, b?: Boot) {
  const boot = b ?? (await call<Boot>(c, "/bootstrap")).data;
  return c.html(
    <Layout boot={boot} title="الصفحة غير موجودة" noindex>
      <div class="empty"><h1>الصفحة غير موجودة</h1><p><a class="btn" href="/">العودة للرئيسية</a></p></div>
    </Layout>,
    404,
  );
}

/** Unknown paths: honour legacy redirects (e.g. old RMZ/Salla URLs) before 404. */
app.notFound(async (c) => {
  const path = new URL(c.req.url).pathname;
  const r = await call<{ to: string | null; code?: number }>(c, `/redirect?path=${encodeURIComponent(decodeURIComponent(path))}`);
  if (r.data.to) return c.redirect(r.data.to, (r.data.code ?? 301) as 301);
  return notFound(c);
});

export default app;
