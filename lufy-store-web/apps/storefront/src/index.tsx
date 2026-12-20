import { Hono, type Context } from "hono";
import { raw } from "hono/html";
import type { Child, FC } from "hono/jsx";
import type { ThemeSettings } from "@lufy/shared";
import { CSS, ICONS, JS, PAY_BADGES, SW } from "./assets";
import { UX_CSS, UX_JS } from "./ux";
import { PRO_CSS, PRO_JS } from "./pro";
import { PX_JS } from "./px";
import { LANDINGS, LandingPage } from "./landing";
import { LUFY_CSS } from "./lufy";

interface Env {
  API: Fetcher;
}

type Card = { id: string; slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null; rating: number; ratingCount: number; type: string; durationDays: number | null; shortDescription: string; needsChoice?: boolean; hasOptions?: boolean; deliveryMode?: string; offer?: string };
type Boot = { theme: ThemeSettings; loyalty?: { enabled: boolean; earnPerSar: number; referral: boolean }; pixels?: Partial<Record<"meta" | "tiktok" | "snap", string>>; footerPages: { slug: string; title: string }[]; categories: { id: string; slug: string; name: string; imageUrl: string; parentId: string | null }[] };
type C = Context<{ Bindings: Env }>;

const app = new Hono<{ Bindings: Env }>();
const ASSET_VER = "L4";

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
/** Inline line icon. */
const Ic: FC<{ n: keyof typeof ICONS; cls?: string }> = ({ n, cls }) => <i class={`ic${cls ? ` ${cls}` : ""}`} aria-hidden="true">{raw(ICONS[n])}</i>;
const catHref = (slug: string) => `/c/${encodeURIComponent(slug)}`;
/** External links open in a new tab. */
const ext = (url: string) => (url.startsWith("https://") ? { target: "_blank", rel: "noopener" } : {});
const linkIcon = (url: string): keyof typeof ICONS =>
  url === "/" ? "home" : url.startsWith("/search") ? "grid" : url.startsWith("/reviews") ? "star" : url.startsWith("/account/support") ? "headset" : url.startsWith("/account") ? "user" : url.startsWith("/cart") ? "cart" : url.startsWith("/pages/") ? "check" : url.startsWith("/p/") ? "gift" : "sparkle";
/** The category a menu URL points to (for its thumbnail). */
const catFor = (boot: Boot, url: string) => {
  const m = url.match(/^\/c\/([^?#]+)/);
  if (!m) return null;
  const slug = decodeURIComponent(m[1]!);
  return boot.categories.find((c) => c.slug === slug) ?? null;
};
const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long", year: "numeric" });

/** FAQ accordion (content from the theme, editable in the admin). */
const Faq: FC<{ items: { q: string; a: string }[]; title?: string }> = ({ items, title }) => {
  const list = items.filter((x) => x.q.trim() && x.a.trim());
  if (!list.length) return null;
  return (
    <section class="block faq">
      <div class="sec-head"><h2>{title ?? "الأسئلة الشائعة"}</h2></div>
      <div class="faq-list">
        {list.map((x, i) => (
          <details open={i === 0}>
            <summary><span>{x.q}</span><Ic n="down" /></summary>
            <p>{x.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
};

const HowItWorks: FC = () => (
  <section class="block how lf-how">
    <div class="sec-head"><h2><small class="lf-eyebrow">3 STEPS</small>كيف تشتري؟</h2></div>
    <ol class="how-steps">
      <li><span class="n">1</span><Ic n="sparkle" /><b>اختر باقتك</b><small>تصفّح الأقسام واختر ما يناسبك</small></li>
      <li><span class="n">2</span><Ic n="card" /><b>ادفع بأمان</b><small>مدى، Apple Pay والبطاقات</small></li>
      <li><span class="n">3</span><Ic n="bolt" /><b>استلم فورًا</b><small>في حسابك وعلى واتساب</small></li>
    </ol>
  </section>
);

/** Floating WhatsApp chat: pill button + a chat-style card with quick topics. */
const WaWidget: FC<{ t: any; name: string }> = ({ t, name }) => {
  const w = t.waButton ?? { label: "تواصل معنا", greeting: "", topics: [], hours: "" };
  if (w.direct !== false)
    return (
      <div class="waw" data-waw>
        <a class="waw-btn" href={waLink(t.whatsapp)} data-topic="" target="_blank" rel="noopener" aria-label="تواصل معنا على واتساب">
          <span class="waw-ic">{raw(ICONS.whatsapp)}</span><span class="waw-lb">{w.label}</span>
        </a>
      </div>
    );
  return (
    <div class="waw" data-waw>
      <div class="waw-card" id="waw-card" role="dialog" aria-label="محادثة واتساب" hidden>
        <div class="waw-head">
          <span class="waw-av">{t.logoUrl ? <img src={t.logoUrl} alt="" width="40" height="40" /> : raw(ICONS.whatsapp)}<i class="waw-on" /></span>
          <div class="waw-who"><b>{name}</b><small>{w.hours}</small></div>
          <button type="button" class="waw-x" data-waw-close aria-label="إغلاق">×</button>
        </div>
        <div class="waw-body">
          {w.greeting && <div class="waw-msg">{w.greeting}<time>الآن</time></div>}
          <div class="waw-topics">
            {w.topics.map((x: string) => <a class="waw-topic" href={waLink(t.whatsapp, `مرحبًا، ${x}`)} data-topic={x} target="_blank" rel="noopener">{x}<span aria-hidden="true">←</span></a>)}
          </div>
        </div>
        <a class="waw-start" href={waLink(t.whatsapp)} data-topic="" target="_blank" rel="noopener">{raw(ICONS.whatsapp)} ابدأ المحادثة</a>
      </div>
      <button type="button" class="waw-btn" aria-expanded="false" aria-controls="waw-card" data-waw-toggle>
        <span class="waw-ic">{raw(ICONS.whatsapp)}</span><span class="waw-lb">{w.label}</span>
      </button>
    </div>
  );
};

const TrustStrip: FC<{ whatsapp: boolean; rating?: { average: number; count: number } }> = ({ whatsapp, rating }) => (
  <div class="trust-strip" role="list">
    {rating && rating.count > 0 && <div role="listitem"><Ic n="star" /><span><b>{rating.average.toFixed(1)} من 5</b><small>{rating.count} تقييم موثّق</small></span></div>}
    <div role="listitem"><Ic n="bolt" /><span><b>تسليم فوري</b><small>بعد الدفع مباشرة</small></span></div>
    <div role="listitem"><Ic n="shield" /><span><b>دفع آمن</b><small>مدفوعات مشفّرة</small></span></div>
    {whatsapp && <div role="listitem"><Ic n="headset" /><span><b>دعم مباشر</b><small>عبر واتساب</small></span></div>}
  </div>
);

// ─── Layout ──────────────────────────────────────────────────────────────────

const Layout: FC<{ boot: Boot; title: string; description?: string; canonical?: string; image?: string | null; jsonLd?: object; children?: Child; noindex?: boolean; page?: Record<string, unknown> }> = (p) => {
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
        <script type="speculationrules">{raw(JSON.stringify({ prerender: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: ["/api/*", "/account*", "/cart", "/login*", "/r/*", "/checkout/*", "/pay/*", "/welcome*", "/webhooks/*"] } }] }, eagerness: "moderate" }] }))}</script>
        <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${fontParam}:wght@400;500;600;700;800&display=swap`} />
        <link rel="stylesheet" href={`/assets/app.css?v=${ASSET_VER}`} />
        <link rel="stylesheet" href={`/assets/ux.css?v=${ASSET_VER}`} />
        <link rel="stylesheet" href={`/assets/pro.css?v=${ASSET_VER}`} />
        <link rel="stylesheet" href={`/assets/lufy.css?v=${ASSET_VER}`} />
        <style>{raw(`:root{--primary:${t.primaryColor};--accent:${t.accentColor};--bg:${t.backgroundColor};--fg:${t.textColor};--card:${t.cardColor};--line:color-mix(in srgb,${t.textColor} 11%,transparent);--font:'${t.fontFamily.replace(/'/g, "")}'}`)}</style>
        {p.jsonLd && <script type="application/ld+json">{raw(JSON.stringify(p.jsonLd).replace(/</g, "\\u003c"))}</script>}
      </head>
      <body class="lufy">
        <div id="splash" aria-hidden="true">
          <div class="mark">{t.logoUrl ? <img src={t.logoUrl} alt="" fetchpriority="high" /> : <b>{name.charAt(0)}</b>}</div>
          <div class="nm">{name}</div>
          <div class="bar"><i /></div>
        </div>
        <script>{raw("try{if(sessionStorage.getItem('yk_splash'))document.getElementById('splash').remove()}catch(e){}")}</script>
        <div id="nprog"><i /></div>
        <Announce a={t.announcement} />
        <header class="site">
          <div class="container">
            <div class="bar">
              <a class="logo" href="/" aria-label={name}>
                {t.logoUrl ? <img src={t.logoUrl} alt={name} width={44} height={44} /> : null}
                <span class="lf-word"><b>{t.storeName.en || name}</b><small>{name}</small></span>
              </a>
              {t.menus.main.length === 0 && (
                <nav class="lf-nav" aria-label="روابط سريعة">
                  <a href="/">الرئيسية</a>
                  {p.boot.categories.filter((x) => !x.parentId).slice(0, 4).map((x) => <a href={catHref(x.slug)}>{x.name.split("|").pop()!.trim()}</a>)}
                  <a href="/reviews">التقييمات</a>
                </nav>
              )}
              <div class="hicons">
                <button class="hicon" id="search-toggle" aria-label="بحث">{raw(ICONS.search)}</button>
                <a class="hicon" href="/cart" aria-label="السلة">{raw(ICONS.cart)}<span class="badge cart-count" hidden>0</span></a>
                <a class="hicon" href="/account" aria-label="حسابي">{raw(ICONS.user)}</a>
                <button class="hicon" id="menu-toggle" aria-label="القائمة">{raw(ICONS.menu)}</button>
              </div>
            </div>
            {t.menus.main.length > 0 && (
              <nav class="topnav" aria-label="القائمة الرئيسية">
                {t.menus.main.map((m) => (
                  <div class={`tn-item${m.children.length ? " has-sub" : ""}`}>
                    <a href={m.url} {...ext(m.url)}>{m.label}{m.children.length > 0 && <Ic n="down" />}</a>
                    {m.children.length > 0 && <div class="tn-sub">{m.children.map((ch) => <a href={ch.url} {...ext(ch.url)}>{ch.label}</a>)}</div>}
                  </div>
                ))}
              </nav>
            )}
            <form class="searchbar" action="/search" role="search">
              <input id="q" name="q" type="search" placeholder="ابحث عن منتج…" autocomplete="off" aria-label="بحث" />
              <div id="suggest" class="suggest" />
            </form>
          </div>
        </header>
        <div class="drawer-bg" />
        <nav class="drawer" aria-label="القائمة">
          <div class="dr-head">
            <a class="dr-brand" href="/">{t.logoUrl && <img src={t.logoUrl} alt="" width={40} height={40} />}<span>{name}</span></a>
            <button class="dr-x" type="button" id="drawer-close" aria-label="إغلاق"><Ic n="close" /></button>
          </div>
          <form class="dr-search" action="/search" role="search"><Ic n="search" /><input name="q" type="search" placeholder="ابحث عن منتج…" aria-label="بحث" /></form>
          {t.menus.main.length > 0 ? (
            <div class="dr-cats dr-menu">
              {t.menus.main.map((m) => {
                const cat = catFor(p.boot, m.url);
                return (
                  <>
                    <a href={m.url} {...ext(m.url)}>
                      <span class="th">{cat?.imageUrl ? <img src={cat.imageUrl} alt="" loading="lazy" /> : <Ic n={cat ? "box" : linkIcon(m.url)} />}</span>
                      <span class="nm">{m.label}</span>
                      <Ic n="chevron" cls="go" />
                    </a>
                    {m.children.map((ch) => <a class="sub" href={ch.url} {...ext(ch.url)}><span class="nm">{ch.label}</span></a>)}
                  </>
                );
              })}
            </div>
          ) : (
            <>
            <div class="dr-links">
              <a href="/"><Ic n="home" />الرئيسية</a>
              <a href="/search"><Ic n="grid" />جميع المنتجات</a>
              <a href="/reviews"><Ic n="star" />تقييمات العملاء</a>
            </div>
            {p.boot.categories.length > 0 && <h3>الأقسام</h3>}
            <div class="dr-cats">
              {p.boot.categories.filter((x) => !x.parentId).map((x) => (
                <a href={catHref(x.slug)}>
                  <span class="th">{x.imageUrl ? <img src={x.imageUrl} alt="" loading="lazy" /> : <Ic n="box" />}</span>
                  <span class="nm">{x.name}</span>
                  <Ic n="chevron" cls="go" />
                </a>
              ))}
            </div>
            </>
          )}
          <h3>حسابي</h3>
          <div class="dr-links">
            <a href="/account#orders"><Ic n="box" />طلباتي</a>
            <a href="/account/support"><Ic n="headset" />الدعم الفني</a>
            {p.boot.loyalty?.enabled && <a href="/account/points"><Ic n="star" />نقاطي{p.boot.loyalty.referral ? " ودعوة الأصدقاء" : ""}</a>}
          </div>
          {t.whatsapp && (
            <a class="dr-help" href={waLink(t.whatsapp)} target="_blank" rel="noopener">
              <Ic n="headset" /><span><b>تحتاج مساعدة؟</b><small>فريق الدعم متواجد على واتساب</small></span>
            </a>
          )}
        </nav>
        <main class="container">{p.children}</main>
        <footer class="site">
          <div class="container">
            {t.whatsapp && (
              <div class="f-cta">
                <div class="f-cta-ic"><Ic n="headset" /></div>
                <div class="f-cta-tx"><b>هل لديك سؤال قبل الشراء؟</b><span>فريقنا يرد عليك مباشرة عبر واتساب</span></div>
                <a class="btn wa" href={waLink(t.whatsapp)} target="_blank" rel="noopener">{raw(ICONS.whatsapp)} تواصل معنا</a>
              </div>
            )}
            <div class="fcols">
              <div class="f-about">
                <div class="f-brand">{t.logoUrl && <img src={t.logoUrl} alt="" width={56} height={56} />}<span class="lf-word"><b>{t.storeName.en || name}</b><small>{name}</small></span></div>
                {t.footerText && <p class="f-desc">{t.footerText}</p>}
                {socials.length > 0 && (
                  <div class="socials">
                    {socials.map(([k, url]) => <a href={url} target="_blank" rel="noopener" aria-label={k}>{raw(ICONS[k] ?? "")}</a>)}
                  </div>
                )}
              </div>
              {t.menus.footer.length > 0 ? (
                t.menus.footer.map((col) => (
                  <div>
                    <h4>{col.title}</h4>
                    {col.links.map((l) => <a href={l.url} {...ext(l.url)}>{l.label}</a>)}
                  </div>
                ))
              ) : (
                <>
                  <div>
                    <h4>المتجر</h4>
                    <a href="/">الرئيسية</a>
                    <a href="/search">جميع المنتجات</a>
                    <a href="/reviews">تقييمات العملاء</a>
                    {p.boot.footerPages.map((pg) => <a href={`/pages/${encodeURIComponent(pg.slug)}`}>{pg.title}</a>)}
                  </div>
                  <div>
                    <h4>حسابي</h4>
                    <a href="/account">حسابي</a>
                    <a href="/account#orders">طلباتي</a>
                    <a href="/cart">السلة</a>
                  </div>
                </>
              )}
            </div>
            <div class="f-bottom">
              جميع الحقوق محفوظة © {new Date().getFullYear()} {name}
              {t.paymentBadges.length > 0 && <div class="pays">{t.paymentBadges.map((b) => <span class="pay" title={b}>{raw(PAY_BADGES[b] ?? b)}</span>)}</div>}
            </div>
          </div>
        </footer>
        {t.whatsapp && t.waButton?.enabled !== false && <WaWidget t={t} name={name} />}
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
        <script src={`/assets/pro.js?v=${ASSET_VER}`} defer />
        {p.boot.pixels && Object.keys(p.boot.pixels).length > 0 && (
          <>
            <script>{raw(`window.YK_PX=${JSON.stringify(p.boot.pixels)};window.YK_PAGE=${JSON.stringify(p.page ?? {})};`.replace(/</g, "\\u003c"))}</script>
            <script src={`/assets/px.js?v=${ASSET_VER}`} defer />
          </>
        )}
      </body>
    </html>
  );
};

/** Top announcement bar: static or marquee, custom colours, optional tap-to-copy coupon. */
const Announce: FC<{ a: ThemeSettings["announcement"] }> = ({ a }) => {
  const lines = a.text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!a.enabled || (!lines.length && !a.coupon)) return null;
  const msg = (x: string) => (a.link ? <a href={a.link}>{x}</a> : <span>{x}</span>);
  const chip = a.coupon ? <button type="button" class="an-cpn" data-coupon={a.coupon}>استخدم الكود <b dir="ltr">{a.coupon}</b><Ic n="ticket" /></button> : null;
  const style = `--an-bg:${a.bgColor};--an-fg:${a.textColor};--an-dur:${{ slow: 40, normal: 26, fast: 15 }[a.speed]}s`;
  if (!a.animate) {
    return <div class="announce static" style={style}>{lines.map((x, i) => <>{i > 0 && <i class="sep">✦</i>}{msg(x)}</>)}{chip}</div>;
  }
  const items = [...lines.map((x) => msg(x)), ...(chip ? [chip] : [])];
  const reps = Math.max(1, Math.ceil(4 / items.length));
  const group = (hidden: boolean) => (
    <div class="an-group" aria-hidden={hidden ? "true" : undefined}>
      {Array.from({ length: reps }).flatMap(() => items.map((x) => <span class="an-item"><i class="sep">✦</i>{x}</span>))}
    </div>
  );
  return (
    <div class="announce marquee" style={style} role="region" aria-label="إعلان">
      <div class="an-track">{group(false)}{group(true)}</div>
    </div>
  );
};

const ProductCard: FC<{ p: Card }> = ({ p }) => {
  const off = cardOpts.showDiscountBadge && p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const href = `/p/${encodeURIComponent(p.slug)}`;
  return (
    <div class="card lf-card">
      <a class="img" href={href} aria-label={p.name}>
        {off > 0 && <span class="flag">وفّر {off}%</span>}
        {p.deliveryMode === "automatic" && <span class="flag fast">⚡ فوري</span>}
        {p.offer && <span class="flag offer">{p.offer}</span>}
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" decoding="async" width={400} height={400} /> : <span>✦</span>}
      </a>
      <div class="body">
        <a class="name" href={href}>{p.name}</a>
        {p.ratingCount > 0 && <div class="stars">{"★".repeat(Math.round(p.rating))} <span class="hint" style="color:var(--fg)">({p.ratingCount})</span></div>}
        <div class="lf-buy">
          <div class="price">
            {p.hasOptions && <span class="hint" style="font-weight:400">يبدأ من</span>}
            <b><Sar v={p.price} /></b>
            {cardOpts.showCompareAt && p.compareAtPrice && p.compareAtPrice > p.price && <s><Sar v={p.compareAtPrice} /></s>}
          </div>
          {p.needsChoice ? (
            <a class="addbtn" href={href} aria-label={p.hasOptions ? "اختر الباقة" : "أضف للسلة"}>{raw(ICONS.bag)}<span>{p.hasOptions ? "اختر" : "أضف"}</span></a>
          ) : (
            <button class="addbtn" type="button" data-add={p.id} aria-label="أضف للسلة">{raw(ICONS.bag)}<span>أضف</span></button>
          )}
        </div>
      </div>
    </div>
  );
};

const SecHead: FC<{ title: string; href?: string; arrows?: boolean }> = ({ title, href, arrows }) => (
  <div class="sec-head">
    <h2><small class="lf-eyebrow">LUFY · COLLECTION</small>{href ? <a href={href}>{title}</a> : title}</h2>
    {href && <a class="all" href={href}>عرض الكل ›</a>}
    {arrows && (
      <div class="arrows">
        <button class="arrow" type="button" data-dir="prev" aria-label="السابق">›</button>
        <button class="arrow" type="button" data-dir="next" aria-label="التالي">‹</button>
      </div>
    )}
  </div>
);

type Review = { id: string; productId: string | null; product?: { name: string; slug: string }; author: string; rating: number; body: string; verified: boolean; reply: string | null; createdAt: number };
type ReviewList = { items: Review[]; count: number; average: number };

const Stars: FC<{ n: number }> = ({ n }) => <span class="stars" aria-label={`${n} من 5`}>{"★".repeat(Math.round(n))}<span style="opacity:.3">{"★".repeat(5 - Math.round(n))}</span></span>;

const ReviewCard: FC<{ r: Review }> = ({ r }) => (
  <div class="review">
    <div class="rv-head">
      <span class="avatar">{r.author.trim().charAt(0)}</span>
      <div class="who">
        <b>{r.author}</b>
        {r.verified && <span class="ver"><Ic n="check" />مشتري موثّق</span>}
      </div>
      <Stars n={r.rating} />
    </div>
    {r.body && <p>{r.body}</p>}
    {r.product && <a class="rv-prod" href={`/p/${encodeURIComponent(r.product.slug)}`}>{r.product.name}</a>}
    {r.createdAt > 0 && <time class="rv-date">{fmtDate(r.createdAt)}</time>}
    {r.reply && <div class="rv-reply"><b>رد المتجر:</b> {r.reply}</div>}
  </div>
);

/** Rating summary with a 5→1 distribution (computed from the reviews shown). */
const RatingSummary: FC<{ list: ReviewList }> = ({ list }) => {
  const dist = [5, 4, 3, 2, 1].map((n) => list.items.filter((r) => Math.round(r.rating) === n).length);
  const total = list.items.length || 1;
  return (
    <div class="rsum">
      <div class="rsum-avg"><b>{list.average.toFixed(1)}</b><Stars n={list.average} /><span>{list.count} تقييم</span></div>
      <div class="rsum-bars">
        {dist.map((c, i) => (
          <div class="bar-row"><span>{5 - i}</span><Ic n="star" /><i><em style={`width:${Math.round((c / total) * 100)}%`} /></i><small>{c}</small></div>
        ))}
      </div>
    </div>
  );
};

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

// ─── Keep customers signed in: refresh the session cookie (180 days) at most once a day while they browse.
// The API renews the session row itself on use; this keeps the browser cookie in step for page views. ───
const SESSION_DAYS = 180;
app.use("*", async (c, next) => {
  await next();
  if (c.req.method !== "GET" || c.req.path.startsWith("/api/") || !c.res.headers.get("content-type")?.includes("text/html")) return;
  const ck = c.req.header("cookie") ?? "";
  const tok = /(?:^|;\s*)yk_sess=([A-Za-z0-9_-]+)/.exec(ck)?.[1];
  if (!tok || /(?:^|;\s*)yk_sr=1/.test(ck) || c.res.headers.has("set-cookie")) return;
  try {
    c.res.headers.append("set-cookie", `yk_sess=${tok}; Max-Age=${SESSION_DAYS * 86400}; Path=/; HttpOnly; Secure; SameSite=Lax`);
    c.res.headers.append("set-cookie", "yk_sr=1; Max-Age=86400; Path=/; Secure; SameSite=Lax");
  } catch {
    /* immutable (cached) response — try again on the next page */
  }
});

// ─── www → main domain (one canonical address for SEO) ───
app.use("*", async (c, next) => {
  const u = new URL(c.req.url);
  if (u.hostname.startsWith("www.")) {
    u.hostname = u.hostname.slice(4);
    return c.redirect(u.toString(), 301);
  }
  await next();
});

/** Edge cache (works on the custom domain; a no-op on workers.dev) for immutable files: images & versioned assets. */
app.use("*", async (c, next) => {
  const u = new URL(c.req.url);
  if (c.req.method !== "GET" || !/^\/(media\/|assets\/)/.test(u.pathname)) return next();
  const cache = (caches as unknown as { default: Cache }).default;
  const hit = await cache.match(c.req.raw).catch(() => undefined);
  if (hit) return new Response(hit.body, hit);
  await next();
  if (c.res.status === 200) c.executionCtx.waitUntil(cache.put(c.req.raw, c.res.clone()).catch(() => {}));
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
/** Images are immutable per id: keep recent ones in memory so repeat views skip the API worker. */
const MEDIA = new Map<string, { type: string; body: ArrayBuffer }>();
app.get("/media/:id", async (c) => {
  const id = c.req.param("id");
  const hit = MEDIA.get(id);
  const headers = { "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" };
  if (hit) return c.body(hit.body.slice(0), 200, { ...headers, "content-type": hit.type });
  const res = await c.env.API.fetch(new Request(`https://api.internal/v1/store/media/${encodeURIComponent(id)}`));
  if (res.status !== 200) return new Response(res.body, res);
  const body = await res.arrayBuffer();
  const type = res.headers.get("content-type") ?? "image/jpeg";
  if (body.byteLength < 1_500_000) {
    if (MEDIA.size >= 60) MEDIA.delete(MEDIA.keys().next().value!);
    MEDIA.set(id, { type, body });
  }
  return c.body(body.slice(0), 200, { ...headers, "content-type": type });
});

app.get("/assets/app.css", (c) => c.body(CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/app.js", (c) => c.body(JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/ux.css", (c) => c.body(UX_CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/ux.js", (c) => c.body(UX_JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/lufy.css", (c) => c.body(LUFY_CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/pro.css", (c) => c.body(PRO_CSS, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/px.js", (c) => c.body(PX_JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/assets/pro.js", (c) => c.body(PRO_JS, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" }));
app.get("/sw.js",(c) => c.body(SW, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" }));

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

/**
 * Product catalogue feed (Google Merchant RSS format) — accepted by TikTok, Meta, Snapchat and Google catalogues.
 * `g:id` is the product id, the same content_id the pixels send, so ad events match catalogue items.
 */
app.get("/feeds/products.csv", async (c) => feedResponse(c, "csv"));
app.get("/feeds/products.xml", async (c) => feedResponse(c, "xml"));
async function feedResponse(c: C, format: "csv" | "xml") {
  const { data: b } = await call<Boot>(c, "/bootstrap");
  const products: Card[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data } = await call<{ items: Card[]; hasMore: boolean }>(c, `/products?feed=1&perPage=60&page=${page}`);
    products.push(...data.items);
    if (!data.hasMore) break;
  }
  const o = origin(c);
  const x = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[ch]!);
  const abs = (u: string) => (/^https?:/.test(u) ? u : o + (u.startsWith("/") ? u : "/" + u));
  const money = (n: number) => `${n.toFixed(2)} SAR`;
  const brand = b.theme.storeName.en || b.theme.storeName.ar || "LUFY STORE";
  const items = products.filter((p) => p.image && p.price > 0).map((p) => {
    const sale = p.compareAtPrice && p.compareAtPrice > p.price;
    return `<item><g:id>${x(p.id)}</g:id><g:title>${x(p.name.slice(0, 150))}</g:title><g:description>${x((p.shortDescription || p.name).slice(0, 5000))}</g:description><g:link>${x(`${o}/p/${encodeURIComponent(p.slug)}`)}</g:link><g:image_link>${x(abs(p.image!))}</g:image_link><g:availability>in stock</g:availability><g:condition>new</g:condition><g:price>${money(sale ? p.compareAtPrice! : p.price)}</g:price>${sale ? `<g:sale_price>${money(p.price)}</g:sale_price>` : ""}<g:brand>${x(brand)}</g:brand><g:google_product_category>Software</g:google_product_category></item>`;
  });
  if (format === "csv") {
    const q = (v: string) => `"${v.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
    const head = ["sku_id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "brand", "google_product_category"];
    const rows = products.filter((p) => p.image && p.price > 0).map((p) => {
      const sale = p.compareAtPrice && p.compareAtPrice > p.price;
      return [p.id, p.name.slice(0, 150), (p.shortDescription || p.name).slice(0, 5000), "in stock", "new", money(sale ? p.compareAtPrice! : p.price), sale ? money(p.price) : "", `${o}/p/${encodeURIComponent(p.slug)}`, abs(p.image!), brand, "Software"].map(q).join(",");
    });
    return c.body([head.join(","), ...rows].join("\n") + "\n", 200, { "content-type": "text/csv; charset=utf-8", "cache-control": "public, max-age=1800" });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${x(brand)}</title><link>${o}/</link><description>${x(brand)} products</description>${items.join("")}</channel></rss>`;
  return c.body(xml, 200, { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=1800" });
}

// ─── Ad landing pages (/l/tiger, /l/hulk, /l/alqadi) ────────────────────────────

app.get("/l/:key", async (c) => {
  const cfg = LANDINGS[c.req.param("key").toLowerCase()];
  if (!cfg) return c.notFound();
  const [{ data: b }, prods, { data: rv }] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    call<{ items: Card[] }>(c, `/products?category=${encodeURIComponent(cfg.categorySlug)}&perPage=60`).catch(() => ({ data: { items: [] as Card[] } })),
    call<ReviewList>(c, "/reviews?limit=24&scope=store").catch(() => ({ data: { items: [], count: 0, average: 0 } as ReviewList })),
  ]);
  const o = origin(c);
  const abs = (u: string) => (!u ? "" : /^https?:/.test(u) ? u : o + u);
  const catImg = (slug: string) => b.categories.find((x) => x.slug === slug)?.imageUrl ?? "";
  const plans = prods.data.items.map((p) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice, needsChoice: p.needsChoice }));
  if (!plans.length) return c.notFound();
  const t = b.theme;
  const reviews = rv.items.filter((r) => r.rating >= 4 && r.body.trim().length >= 12).slice(0, 14).map((r) => ({ author: r.author, rating: r.rating, body: r.body }));
  return c.html(
    <LandingPage
      cfg={cfg}
      origin={o}
      store={{ name: t.storeName.ar, logo: t.logoUrl, whatsapp: t.whatsapp || "", font: t.fontFamily }}
      heroImage={abs(cfg.heroImage || catImg(cfg.categorySlug))}
      plans={plans}
      reviews={reviews}
      rating={{ average: rv.average || 0, count: rv.count || 0 }}
      others={Object.values(LANDINGS).filter((x) => x.key !== cfg.key).map((x) => ({ key: x.key, brand: x.brand, image: catImg(x.categorySlug) }))}
      pays={(t.paymentBadges || []).map((k) => PAY_BADGES[k]).filter((x): x is string => !!x)}
      pixels={b.pixels as Record<string, string> | undefined}
      assetVer={ASSET_VER}
    />,
  );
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
      <section class="lf-hero" aria-label={name0(t)}>
        <div class="lf-aurora" aria-hidden="true"><i /><i /><i /></div>
        <div class="lf-hero-tx">
          <span class="lf-pill"><i />{t.tagline || "متجر رقمي سعودي"}</span>
          <h1>كل اللي تحتاجه رقميًا<br /><em>يبدأ من {t.storeName.ar}</em></h1>
          <p>اشتراكات وخدمات رقمية بتجربة شراء سريعة وآمنة، ودعم مباشر يرد عليك عبر واتساب.</p>
          <div class="lf-cta">
            <a class="btn lf-btn" href="/search">تصفّح المنتجات</a>
            {t.whatsapp && <a class="btn ghost lf-btn2" href={waLink(t.whatsapp)} target="_blank" rel="noopener">{raw(ICONS.whatsapp)} اسألنا</a>}
          </div>
          <ul class="lf-stats">
            <li><b>⚡</b><span>تفعيل سريع</span></li>
            <li><b>🔒</b><span>دفع آمن</span></li>
            <li><b>💬</b><span>دعم مباشر</span></li>
          </ul>
        </div>
        <div class="lf-orb" aria-hidden="true">
          <span class="r1" /><span class="r2" /><span class="r3" />
          {t.logoUrl ? <img src={t.logoUrl} alt="" fetchpriority="high" /> : <b>L</b>}
        </div>
      </section>
      {t.home.showCategoryCircles && topCats.length > 0 && (
        <nav class="lf-tiles" aria-label="الأقسام">
          {topCats.map((x) => (
            <a class="lf-tile" href={`/c/${encodeURIComponent(x.slug)}`}>
              {x.imageUrl ? <img src={x.imageUrl} alt="" loading="lazy" /> : <span class="ph">◆</span>}
              <span class="nm">{x.name.split("|").pop()!.trim()}<i>←</i></span>
            </a>
          ))}
        </nav>
      )}
      {t.home.showTrustStrip && <TrustStrip whatsapp={!!t.whatsapp} rating={reviews.count > 0 ? reviews : undefined} />}
      {sections.map((s) => (
        <section class="section">
          <SecHead title={s.name} href={s.slug ? `/c/${encodeURIComponent(s.slug)}` : "/search"} arrows={s.items.length > 4} />
          {s.items.length ? <Rail items={s.items} /> : <div class="empty">لا توجد منتجات حاليًا</div>}
        </section>
      ))}
      {t.home.showHowItWorks && <HowItWorks />}
      {reviews.count > 0 && (
        <section class="testimonials">
          <div class="t-head">
            <div>
              <h2>تقييمات العملاء</h2>
              <div class="t-score"><Stars n={reviews.average} /><b>{reviews.average.toFixed(1)}</b><span>· {reviews.count} تقييم</span></div>
            </div>
            <a href="/reviews">مشاهدة الكل</a>
          </div>
          <div class="rail rv-rail">{reviews.items.map((r) => <ReviewCard r={r} />)}</div>
        </section>
      )}
      {t.home.showFaq && <Faq items={t.faq} />}
    </Layout>,
  );
});

const name0 = (t: ThemeSettings) => t.storeName.ar;

const SORTS = [["", "المميزة"], ["best", "الأكثر مبيعًا"], ["new", "الأحدث"], ["price_asc", "الأقل سعرًا"], ["price_desc", "الأعلى سعرًا"], ["rating", "الأعلى تقييمًا"]] as const;
/** Sort as horizontally scrollable chips (links: works without JS, prerenders instantly). */
const SortBar: FC<{ base: string; sort?: string }> = ({ base, sort }) => (
  <nav class="chips" aria-label="الترتيب">
    <span class="chips-l"><Ic n="sliders" /></span>
    {SORTS.map(([v, l]) => (
      <a class={`chip${(sort ?? "") === v ? " on" : ""}`} href={`${base}${v ? `${base.includes("?") ? "&" : "?"}sort=${v}` : ""}`}>{l}</a>
    ))}
  </nav>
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
  const [{ data: b }, cat, list, rv] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    call<{ nameAr: string; description: string; seoTitle: string; seoDescription: string }>(c, `/categories/${encodeURIComponent(slug)}`),
    call<{ items: Card[]; hasMore: boolean }>(c, `/products?category=${encodeURIComponent(slug)}&sort=${sort}&page=${page}`),
    call<ReviewList>(c, `/reviews?category=${encodeURIComponent(slug)}&limit=30`),
  ]);
  if (cat.status === 404) return notFound(c, b);
  const me = b.categories.find((x) => x.slug === slug);
  const parent = me?.parentId ? b.categories.find((x) => x.id === me.parentId) : undefined;
  const kids = b.categories.filter((x) => x.parentId && x.parentId === (me?.parentId ?? me?.id));
  return c.html(
    <Layout boot={b} title={`${cat.data.seoTitle || cat.data.nameAr} | ${b.theme.storeName.ar}`} description={cat.data.seoDescription || cat.data.description || undefined} canonical={`${origin(c)}/c/${encodeURIComponent(slug)}${page > 1 ? `?page=${page}` : ""}`}>
      <div class="crumbs"><a href="/">الرئيسية</a>{parent && <> › <a href={catHref(parent.slug)}>{parent.name}</a></>} › <span>{cat.data.nameAr}</span></div>
      <header class="cat-hero">
        {me?.imageUrl && <img src={me.imageUrl} alt="" width={84} height={84} />}
        <div>
          <h1>{cat.data.nameAr}</h1>
          {cat.data.description ? <p>{cat.data.description}</p> : <p>{list.data.items.length}{list.data.hasMore ? "+" : ""} منتج</p>}
        </div>
      </header>
      {kids.length > 0 && (
        <nav class="subcats" aria-label="الأقسام الفرعية">
          {parent && <a href={catHref(parent.slug)}>الكل</a>}
          {kids.map((k) => <a class={k.slug === slug ? "on" : ""} href={catHref(k.slug)}>{k.imageUrl && <img src={k.imageUrl} alt="" loading="lazy" />}{k.name}</a>)}
        </nav>
      )}
      <SortBar base={`/c/${encodeURIComponent(slug)}`} sort={sort} />
      <Grid items={list.data.items} />
      <Pager base={`/c/${encodeURIComponent(slug)}?sort=${sort}`} page={page} hasMore={list.data.hasMore} />
      {rv.status === 200 && rv.data.count > 0 && (
        <section class="block" id="reviews">
          <div class="sec-head"><h2>آراء عملاء {cat.data.nameAr}</h2></div>
          <div class="rv-layout">
            <RatingSummary list={rv.data} />
            <div class="rv-grid">{rv.data.items.map((r) => <ReviewCard r={r} />)}</div>
          </div>
        </section>
      )}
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
      <form class="search-hero" action="/search" role="search">
        <Ic n="search" />
        <input name="q" type="search" value={q} placeholder="ابحث عن منتج، اشتراك، باقة…" aria-label="بحث" />
        {sort && <input type="hidden" name="sort" value={sort} />}
        <button class="btn" type="submit">بحث</button>
      </form>
      <h1 class="title">{q ? <>نتائج «{q}»</> : "جميع المنتجات"}</h1>
      <SortBar base={`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`} sort={sort} />
      {list.items.length ? <Grid items={list.items} /> : (
        <div class="empty-state">
          <div class="es-ic"><Ic n="search" /></div>
          <h2>لم نجد نتائج{q ? <> لـ «{q}»</> : ""}</h2>
          <p>جرّب كلمة أخرى أو تصفّح الأقسام</p>
          <div class="subcats center">{b.categories.filter((x) => !x.parentId).map((k) => <a href={catHref(k.slug)}>{k.imageUrl && <img src={k.imageUrl} alt="" loading="lazy" />}{k.name}</a>)}</div>
        </div>
      )}
      <Pager base={`/search?q=${encodeURIComponent(q)}&sort=${sort}`} page={page} hasMore={list.hasMore} />
    </Layout>,
  );
});

type ProductPage = Card & { optionName: string; options: { id: string; label: string; price: number; compareAtPrice: number | null }[]; inputFields: { id: string; label: string; required: boolean; placeholder?: string }[]; description: string; images: { url: string; alt?: string }[]; deliveryMode: string; seoTitle: string; seoDescription: string; categories: { slug: string; name: string }[]; similar: Card[]; offer: string | null };

app.get("/p/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), call<ProductPage>(c, `/products/${encodeURIComponent(slug)}`)]);
  const reviews = res.status === 200 ? (await call<ReviewList>(c, `/reviews?productId=${res.data.id}&limit=20`)).data : { items: [], count: 0, average: 0 };
  // No product reviews yet → show the store's own reviews (clearly labelled) instead of an empty block.
  const storeReviews = res.status === 200 && reviews.count === 0 ? (await call<ReviewList>(c, "/reviews?limit=8&scope=store")).data : null;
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
      page={{ type: "product", id: p.id, value: firstPrice }}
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
          <div class="p-chips">
            {p.categories[0] && <a class="pchip" href={catHref(p.categories[0].slug)}>{p.categories[0].name}</a>}
            {p.deliveryMode === "automatic" ? <span class="pchip gold"><Ic n="bolt" />تسليم فوري</span> : <span class="pchip"><Ic n="clock" />تسليم يدوي</span>}
            {p.offer && <span class="pchip offer"><Ic n="gift" />{p.offer}</span>}
            {b.loyalty?.enabled && Math.floor(firstPrice * b.loyalty.earnPerSar) > 0 && <span class="pchip pts"><Ic n="star" />اكسب {Math.floor(firstPrice * b.loyalty.earnPerSar)} نقطة</span>}
          </div>
          <h1>{p.name}</h1>
          {p.ratingCount > 0 && <a class="rate-link" href="#reviews"><Stars n={p.rating} /> <b>{p.rating.toFixed(1)}</b> <span>({p.ratingCount} تقييم)</span></a>}
          <div class="price-card">
            <div class="price-box">
              <span class="now"><Sar v={firstPrice} /></span>
              {p.compareAtPrice && p.compareAtPrice > p.price && !p.options.length && <s><Sar v={p.compareAtPrice} /></s>}
              {saved > 0 && <span class="save">وفّرت <Sar v={saved} /></span>}
            </div>
            <div class="hint">السعر شامل الضريبة</div>
          </div>
          {p.shortDescription && <p class="lead">{p.shortDescription}</p>}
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
            {b.theme.whatsapp && <a class="wa-link" href={waLink(b.theme.whatsapp, `مرحبًا، أستفسر عن: ${p.name}\n${url}`)} target="_blank" rel="noopener">{raw(ICONS.whatsapp)} لديك سؤال؟ استفسر عبر واتساب</a>}
          </div>
          <div class="trust">
            <div><Ic n={p.deliveryMode === "automatic" ? "bolt" : "clock"} /><span><b>{p.deliveryMode === "automatic" ? "تسليم فوري" : "تسليم سريع"}</b><small>{p.deliveryMode === "automatic" ? "يصلك بعد الدفع مباشرة" : "بعد مراجعة الطلب"}</small></span></div>
            <div><Ic n="shield" /><span><b>دفع آمن</b><small>مدفوعات مشفّرة</small></span></div>
            {p.durationDays ? <div><Ic n="calendar" /><span><b>{p.durationDays} يوم</b><small>مدة الاشتراك</small></span></div> : <div><Ic n="box" /><span><b>في حسابك</b><small>بيانات التسليم محفوظة</small></span></div>}
            {b.theme.whatsapp ? <div><Ic n="headset" /><span><b>دعم مباشر</b><small>عبر واتساب</small></span></div> : <div><Ic n="check" /><span><b>خطوات بسيطة</b><small>شراء خلال دقيقة</small></span></div>}
          </div>
          <ol class="recv">
            <li><Ic n="card" /><span>أكمل الدفع</span></li>
            <li><Ic n="whatsapp" /><span>يصلك إشعار واتساب</span></li>
            <li><Ic n="box" /><span>بياناتك في «طلباتي»</span></li>
          </ol>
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
      <section class="block" id="reviews">
        <div class="sec-head"><h2>آراء العملاء</h2></div>
        {reviews.count > 0 ? (
          <div class="rv-layout">
            <RatingSummary list={reviews} />
            <div class="rv-grid">{reviews.items.map((r) => <ReviewCard r={r} />)}</div>
          </div>
        ) : (
          <>
            <div class="empty-state slim"><div class="es-ic"><Ic n="star" /></div><p>لا توجد تقييمات لهذا المنتج بعد. التقييم متاح لمن اشترى المنتج بعد استلام طلبه.</p></div>
            {storeReviews && storeReviews.count > 0 && (
              <div class="store-rv">
                <div class="t-head"><div><h3>آراء عملاء المتجر</h3><div class="t-score"><Stars n={storeReviews.average} /><b>{storeReviews.average.toFixed(1)}</b><span>· {storeReviews.count} تقييم</span></div></div><a href="/reviews">مشاهدة الكل</a></div>
                <div class="rail rv-rail">{storeReviews.items.map((r) => <ReviewCard r={r} />)}</div>
              </div>
            )}
          </>
        )}
      </section>
      {p.similar.length > 0 && (
        <section class="section">
          <SecHead title="قد يعجبك أيضًا" arrows={p.similar.length > 4} />
          <Rail items={p.similar} />
        </section>
      )}
      {b.theme.home.showFaq && <Faq items={b.theme.faq.slice(0, 4)} />}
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
      <div class="crumbs"><a href="/">الرئيسية</a> › <span>{pg.title}</span></div>
      <article class="doc">
        <h1>{pg.title}</h1>
        <Md src={pg.content} />
      </article>
    </Layout>,
  );
});

/** Minimal, safe Markdown-ish rendering for admin pages: headings, bullet/numbered lists, paragraphs (text only, no HTML). */
const Md: FC<{ src: string }> = ({ src }) => {
  const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1");
  const blocks = src.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.split("\n").filter((l) => l.trim()));
  const out: Child[] = [];
  for (const lines of blocks) {
    if (!lines.length) continue;
    let rest = lines;
    if (/^#{1,6}\s/.test(rest[0]!)) {
      const lvl = rest[0]!.match(/^#+/)![0].length;
      out.push(lvl <= 2 ? <h2>{clean(rest[0]!.replace(/^#+\s*/, ""))}</h2> : <h3>{clean(rest[0]!.replace(/^#+\s*/, ""))}</h3>);
      rest = rest.slice(1);
      if (!rest.length) continue;
    }
    if (rest.every((l) => /^\s*[-*•]\s+/.test(l))) out.push(<ul>{rest.map((l) => <li>{clean(l.replace(/^\s*[-*•]\s+/, ""))}</li>)}</ul>);
    else if (rest.every((l) => /^\s*\d+[.)-]\s*/.test(l))) out.push(<ol>{rest.map((l) => <li>{clean(l.replace(/^\s*\d+[.)-]\s*/, ""))}</li>)}</ol>);
    else out.push(<p>{rest.map((l, i) => <>{i > 0 && <br />}{clean(l.replace(/^#+\s*/, ""))}</>)}</p>);
  }
  return <div class="prose">{out}</div>;
};

app.get("/cart", async (c) => {
  const { data: b } = await call<Boot>(c, "/bootstrap");
  return c.html(
    <Layout boot={b} title={`السلة | ${b.theme.storeName.ar}`} noindex>
      <script>{raw(`window.YK_IC=${JSON.stringify(Object.fromEntries((["trash", "ticket", "edit", "lock", "shield", "chevron"] as const).map((k) => [k, `<i class="ic">${ICONS[k]}</i>`])))}`.replace(/</g, "\\u003c"))}</script>
      <h1 class="title">سلة التسوق</h1>
      <ol class="steps2"><li class="on"><i>1</i>السلة</li><li><i>2</i>تسجيل الدخول</li><li><i>3</i>الدفع</li><li><i>4</i>الاستلام</li></ol>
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
  const t = b.theme;
  const smsForm = (
    <form id="login" class="stack" novalidate>
      <div id="step1" class="stack">
        <label class="phone-field">
          <Ic n="phone" />
          <input id="phone" type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" required autocomplete="tel" aria-label="رقم الجوال" />
        </label>
        <button type="button" class={methods.whatsappInbound ? "btn ghost" : "btn"} id="send">إرسال رمز التحقق</button>
      </div>
      <div id="step2" class="stack" hidden>
        <div class="sent-to">أرسلنا رمز التحقق عبر <b id="sentvia" /> إلى <b id="sent-phone" dir="ltr" /> <button type="button" class="linkbtn" id="change-phone">تغيير الرقم</button></div>
        <div id="dev" class="notice" hidden />
        <div class="otp" dir="ltr" role="group" aria-label="رمز التحقق">
          {[0, 1, 2, 3, 4, 5].map((i) => <input inputmode="numeric" maxlength={1} autocomplete={i === 0 ? "one-time-code" : "off"} aria-label={`الرقم ${i + 1}`} />)}
        </div>
        <input id="code" class="sr" tabindex={-1} aria-hidden="true" />
        <input class="field" id="name" placeholder="اسمك (يظهر في طلباتك وتقييماتك)" autocomplete="name" />
        <button class="btn" id="verify">تأكيد الدخول</button>
        <div class="resend">
          <span id="resend-t" />
          <button type="button" class="linkbtn" id="resend" hidden>إعادة إرسال الرمز</button>
          {!methods.whatsappInbound && <button type="button" class="linkbtn" id="viasms" hidden>أرسل برسالة نصية</button>}
        </div>
      </div>
      <div class="err" id="err" role="alert" />
    </form>
  );
  return c.html(
    <Layout boot={b} title={`تسجيل الدخول | ${t.storeName.ar}`} noindex>
      <div class="auth">
        <div class="auth-card">
          <div class="auth-logo">{t.logoUrl ? <img src={t.logoUrl} alt="" width={64} height={64} /> : <Ic n="user" />}</div>
          <h1>مرحبًا بك في {t.storeName.ar}</h1>
          <p class="sub">سجّل دخولك برقم جوالك، ويُنشأ حسابك تلقائيًا إن كنت جديدًا.</p>
          {methods.whatsappInbound ? (
            <>
              <div id="walogin" class="stack">
                <a class="btn wa" id="wa-btn" href="#" target="_blank" rel="noopener" aria-disabled="true">{raw(ICONS.whatsapp)} الدخول عبر واتساب</a>
                <div id="wa-wait" class="notice" hidden>بانتظار رسالتك على واتساب… اضغط «إرسال» في واتساب ثم ارجع لهذه الصفحة.</div>
                <div class="err" id="wa-err" />
              </div>
              <div class="or"><span>أو برمز تحقق</span></div>
              {smsForm}
            </>
          ) : (
            smsForm
          )}
          <p class="auth-foot"><Ic n="shield" /> بياناتك محمية ولا نشاركها مع أي جهة</p>
        </div>
      </div>
    </Layout>,
  );
});

type Me = { group?: { name: string; color: string; discountPercent: number } | null; name: string | null; phone: string; email: string | null; wallet: number; points: number; referralCode: string; marketingWhatsapp: boolean; marketingSms: boolean; marketingEmail: boolean };

// ─── After login: ask the customer's name once (shown on orders and reviews) ───
app.get("/welcome", async (c) => {
  const raw0 = c.req.query("next") ?? "/account";
  const next = raw0.startsWith("/") && !raw0.startsWith("//") && !raw0.startsWith("/\\") ? raw0 : "/account";
  const [{ data: b }, meRes] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    c.env.API.fetch(new Request("https://api.internal/v1/store/auth/me", { headers: { cookie: c.req.header("cookie") ?? "" } })),
  ]);
  if (meRes.status === 401) return c.redirect(`/login?next=${encodeURIComponent(next)}`);
  const me = (await meRes.json()) as Me;
  if (me.name?.trim()) return c.redirect(next);
  const t = b.theme;
  return c.html(
    <Layout boot={b} title={`أهلًا بك | ${t.storeName.ar}`} noindex>
      <div class="auth">
        <div class="auth-card">
          <div class="auth-logo">{t.logoUrl ? <img src={t.logoUrl} alt="" width={64} height={64} /> : <Ic n="user" />}</div>
          <h1>أهلًا بك 👋</h1>
          <p class="sub">وش نناديك؟ اسمك يظهر في طلباتك وتقييماتك.</p>
          <form id="welcome-form" class="stack" data-next={next} novalidate>
            <input class="field" id="wname" required minlength={2} maxlength={80} autocomplete="name" placeholder="اسمك" autofocus />
            <button class="btn">متابعة</button>
            <div class="err" id="werr" role="alert" />
          </form>
        </div>
      </div>
    </Layout>,
  );
});

app.get("/account", async (c) => {
  const [{ data: b }, meRes] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    c.env.API.fetch(new Request("https://api.internal/v1/store/auth/me", { headers: { cookie: c.req.header("cookie") ?? "" } })),
  ]);
  if (meRes.status === 401) return c.redirect("/login?next=/account");
  const me = (await meRes.json()) as Me;
  const orders = (await (await c.env.API.fetch(new Request("https://api.internal/v1/store/orders", { headers: { cookie: c.req.header("cookie") ?? "" } }))).json()) as { number: number; status: string; statusLabel: string; total: number; createdAt?: number; items: { name: string }[] }[];
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const supportUnread = ((await (await c.env.API.fetch(new Request("https://api.internal/v1/store/support/unread", { headers: { cookie: c.req.header("cookie") ?? "" } }))).json().catch(() => ({}))) as { unread?: number }).unread ?? 0;
  const STEP_ICON: Record<string, keyof typeof ICONS> = { delivered: "check", pending_payment: "card", processing: "clock", paid: "clock" };
  return c.html(
    <Layout boot={b} title={`حسابي | ${b.theme.storeName.ar}`} noindex>
      <div class="acct">
        <div class="acct-hero">
          <span class="avatar xl">{(me.name ?? "").trim().charAt(0) || <Ic n="user" />}</span>
          <div class="who">
            <h1>أهلًا{me.name ? `، ${me.name}` : " بك"}</h1>
            <span dir="ltr">{me.phone}</span>
            {me.group && <span class="grp-chip" style={`--g:${me.group.color}`}>👑 عضو {me.group.name}{me.group.discountPercent > 0 && ` · خصم ${me.group.discountPercent}% على كل طلباتك`}</span>}
          </div>
          <button class="icon-btn" type="button" data-logout aria-label="تسجيل الخروج" title="تسجيل الخروج"><Ic n="logout" /></button>
        </div>
        <div class="stats">
          <div><Ic n="box" /><b>{orders.length}</b><span>الطلبات</span></div>
          <div><Ic n="check" /><b>{delivered}</b><span>مكتملة</span></div>
          <div><Ic n="wallet" /><b><Sar v={me.wallet} /></b><span>الرصيد</span></div>
        </div>
        {b.loyalty?.enabled && (
          <a class="acct-link pts-card" href="/account/points">
            <Ic n="star" />
            <span><b>نقاطي: {me.points.toLocaleString("en-US")} نقطة</b><small>{b.loyalty.referral ? "اكسب نقاطًا مع كل طلب وعند دعوة أصدقائك" : "اكسب نقاطًا مع كل طلب واستخدمها كخصم"}</small></span>
            <Ic n="chevron" cls="go" />
          </a>
        )}
        <a class="acct-link" href="/account/support">
          <Ic n="headset" />
          <span><b>الدعم الفني</b><small>تذاكرك ومتابعة مشاكل الطلبات</small></span>
          {supportUnread > 0 && <em class="dot-badge">{supportUnread}</em>}
          <Ic n="chevron" cls="go" />
        </a>
        <section id="orders" class="acct-sec">
          <h2>طلباتي</h2>
          {orders.length === 0 ? (
            <div class="empty-state slim">
              <div class="es-ic"><Ic n="box" /></div>
              <p>لا توجد طلبات بعد، ابدأ بأول طلب الآن</p>
              <a class="btn" href="/">تصفّح المنتجات</a>
            </div>
          ) : (
            <div class="olist2">
              {orders.map((o) => (
                <a class="ocard" href={`/account/orders/${o.number}`}>
                  <span class={`oic ${o.status}`}><Ic n={STEP_ICON[o.status] ?? "box"} /></span>
                  <span class="ob">
                    <span class="ot"><b>طلب #{o.number}</b><span class={`status ${o.status}`}>{o.statusLabel}</span></span>
                    <span class="oi">{o.items.map((i) => i.name).join("، ")}</span>
                    <span class="om">{o.createdAt ? <time>{fmtDate(o.createdAt)}</time> : <span />}<b><Sar v={o.total} /></b></span>
                  </span>
                </a>
              ))}
            </div>
          )}
        </section>
        <details class="acct-sec acc-set">
          <summary><Ic n="user" /><span>بياناتي وتفضيلات التواصل</span><Ic n="down" cls="chev" /></summary>
          <form id="account" class="stack">
            <label class="fl"><span>الاسم</span><input class="field" name="name" value={me.name ?? ""} autocomplete="name" /></label>
            <label class="fl"><span>البريد الإلكتروني (اختياري)</span><input class="field" name="email" type="email" dir="ltr" value={me.email ?? ""} autocomplete="email" /></label>
            <b>استقبال العروض والتخفيضات</b>
            <label class="switch"><input type="checkbox" name="mw" checked={me.marketingWhatsapp} /><i />عبر واتساب</label>
            <label class="switch"><input type="checkbox" name="ms" checked={me.marketingSms} /><i />عبر الرسائل النصية</label>
            <label class="switch"><input type="checkbox" name="me" checked={me.marketingEmail} /><i />عبر البريد الإلكتروني</label>
            <button class="btn">حفظ التغييرات</button>
            <div class="hint" id="saved" role="status" />
          </form>
        </details>
      </div>
    </Layout>,
  );
});

const Timeline: FC<{ status: string }> = ({ status }) => {
  if (status === "cancelled" || status === "expired" || status === "refunded") return null;
  const steps = ["تم الطلب", "تم الدفع", "قيد التجهيز", "تم التسليم"];
  const at = { pending_payment: 0, paid: 1, processing: 2, delivered: 3 }[status] ?? 0;
  return (
    <ol class="timeline" aria-label="حالة الطلب">
      {steps.map((x, i) => <li class={i < at ? "done" : i === at ? (i === 3 ? "done" : "now") : ""}><i>{i < at || (i === 3 && at === 3) ? raw(ICONS.check) : i + 1}</i><span>{x}</span></li>)}
    </ol>
  );
};

type OrderView = { id: string; number: number; status: string; statusLabel: string; total: number; discount: number; couponCode: string | null; vat: number; createdAt: number; payUrl: string | null; payPath?: string | null; items: { id: string; productId: string; name: string; image: string | null; optionLabel: string | null; fields: { label: string; value: string }[]; qty: number; unitPrice: number; total: number; deliveryMode: string; delivered: string[] }[] };

/** The store's own pay page: card fields from the gateway's Web SDK, styled like the store. */
app.get("/pay/:number", async (c) => {
  const num = c.req.param("number");
  const [{ data: b }, res] = await Promise.all([
    call<Boot>(c, "/bootstrap"),
    c.env.API.fetch(new Request(`https://api.internal/v1/store/orders/${encodeURIComponent(num)}`, { headers: { cookie: c.req.header("cookie") ?? "", "cf-connecting-ip": c.req.header("cf-connecting-ip") ?? "" } })),
  ]);
  if (res.status === 401) return c.redirect(`/login?next=/pay/${encodeURIComponent(num)}`);
  if (res.status !== 200) return notFound(c, b);
  const o = (await res.json()) as OrderView;
  if (o.status !== "pending_payment") return c.redirect(`/account/orders/${o.number}`);
  if (!o.payPath && o.payUrl) return c.redirect(o.payUrl);
  const t = b.theme;
  return c.html(
    <Layout boot={b} title={`الدفع — طلب #${o.number}`} noindex>
      <ol class="steps2"><li class="done"><i>1</i>السلة</li><li class="done"><i>2</i>تسجيل الدخول</li><li class="on"><i>3</i>الدفع</li><li><i>4</i>الاستلام</li></ol>
      <div class="paypage" id="paypage" data-number={String(o.number)} data-fg={t.textColor} data-card={t.backgroundColor} data-line={`color-mix(in srgb, ${t.textColor} 18%, transparent)`} data-primary={t.primaryColor}>
        <div class="pp-main panel">
          <h1 class="pp-h">{raw(ICONS.lock)} الدفع الآمن</h1>
          <p class="hint">طلب #{o.number} — أدخل بيانات بطاقتك. البيانات تُشفّر وتُرسل مباشرة للبنك ولا تُحفظ في المتجر.</p>
          <div class="pp-brands"><span>mada مدى</span><span>VISA</span><span>Mastercard</span></div>
          <div class="pp-card"><div id="ni-card"><div class="skel" style="height:220px" /></div></div>
          <div class="err" id="pp-err" />
          <button class="btn pp-pay" id="pp-pay" type="button" disabled>{raw(ICONS.lock)} ادفع <Sar v={o.total} /></button>
          <div class="pp-or"><span>أو</span></div>
          <button class="btn ghost pp-alt" id="pp-alt" type="button"><span class="pp-alt-ap">ادفع بـ Apple Pay</span><span class="pp-alt-other">الدفع عبر صفحة البنك الآمنة</span></button>
          <p class="hint pp-note">{raw(ICONS.shield)} مدعوم من Network International — معتمد PCI DSS</p>
        </div>
        <aside class="pp-sum panel">
          <b>ملخص الطلب</b>
          {o.items.map((i) => (
            <div class="row"><span>{i.name}{i.optionLabel ? ` (${i.optionLabel})` : ""} × {i.qty}</span><span><Sar v={i.total} /></span></div>
          ))}
          {o.discount > 0 && <div class="row"><span>الخصم</span><span>−<Sar v={o.discount} /></span></div>}
          <div class="row total"><span>الإجمالي</span><span style="color:var(--primary)"><Sar v={o.total} /></span></div>
        </aside>
      </div>
      <div class="ni3ds" id="ni-3ds-wrap" hidden><div class="ni3ds-box"><div class="hint" style="text-align:center;margin-bottom:8px">تحقق البنك — أكمل الخطوة للمتابعة</div><div id="ni-3ds" /></div></div>
    </Layout>,
  );
});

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
    <Layout boot={b} title={`طلب #${o.number}`} noindex page={["paid", "processing", "delivered"].includes(o.status) ? { type: "purchase", id: o.id, number: o.number, value: o.total, items: o.items.map((i) => ({ id: i.productId, qty: i.qty, price: i.unitPrice })) } : undefined}>
      <div class="panel order-panel" style="max-width:720px" {...(waiting ? { "data-order-poll": String(o.number), "data-status": o.status } : {})}>
        <div class="crumbs" style="margin-top:0"><a href="/account">حسابي</a> › <span>طلب #{o.number}</span></div>
        <h1 class="o-title">طلب #{o.number} <span class={`status ${o.status}`}>{o.statusLabel}</span></h1>
        {o.createdAt > 0 && <p class="hint" style="margin:-6px 0 12px">{fmtDate(o.createdAt)}</p>}
        <Timeline status={o.status} />
        {o.status === "pending_payment" && (
          <div class="notice">
            بانتظار إتمام الدفع. إن لم تُفتح صفحة الدفع، اضغط الزر أدناه. تتحدث هذه الصفحة تلقائيًا بعد الدفع.
            {o.payPath ? <p><a class="btn" href={o.payPath}>ادفع الآن</a></p> : o.payUrl && <p><a class="btn" href={o.payUrl} target="_blank" rel="noopener">ادفع الآن</a></p>}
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
        <div class="help-row">
          <a class="btn ghost" href="/account">طلباتي</a>
          <a class="btn ghost" href={`/account/support?order=${o.number}`}><Ic n="headset" /> مشكلة في الطلب؟</a>
        </div>
      </div>
    </Layout>,
  );
});

app.get("/reviews", async (c) => {
  const [{ data: b }, { data: rv }] = await Promise.all([call<Boot>(c, "/bootstrap"), call<ReviewList>(c, "/reviews?limit=50&scope=store")]);
  return c.html(
    <Layout boot={b} title={`تقييمات العملاء | ${b.theme.storeName.ar}`} canonical={`${origin(c)}/reviews`}>
      <h1 class="title">تقييمات العملاء</h1>
      <p class="subtitle">آراء حقيقية من عملاء اشتروا من المتجر</p>
      {rv.count > 0 ? (
        <div class="rv-layout">
          <RatingSummary list={rv} />
          <div class="rv-grid">{rv.items.map((r) => <ReviewCard r={r} />)}</div>
        </div>
      ) : <div class="empty-state"><div class="es-ic"><Ic n="star" /></div><h2>لا توجد تقييمات بعد</h2></div>}
    </Layout>,
  );
});

// ─── Support tickets ────────────────────────────────────────────────────────

type TicketRow = { number: number; subject: string; categoryLabel: string; status: string; statusLabel: string; unread: boolean; lastMessageAt: number };
type TicketView = { number: number; subject: string; categoryLabel: string; status: string; statusLabel: string; orderNumber: number | null; createdAt: number; messages: { id: string; authorType: string; authorName: string | null; body: string; createdAt: number }[] };
const TICKET_CATS = [["order", "مشكلة في طلب"], ["activation", "التفعيل والاستخدام"], ["payment", "الدفع"], ["refund", "استرجاع أو استبدال"], ["other", "استفسار آخر"]] as const;
const authed = (c: C, path: string) => c.env.API.fetch(new Request(`https://api.internal/v1/store${path}`, { headers: { cookie: c.req.header("cookie") ?? "" } }));
const fmtTime = (ms: number) => new Date(ms).toLocaleString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

app.get("/account/support", async (c) => {
  const [{ data: b }, res, ordersRes] = await Promise.all([call<Boot>(c, "/bootstrap"), authed(c, "/support/tickets"), authed(c, "/orders")]);
  if (res.status === 401) return c.redirect("/login?next=/account/support");
  const tickets = (await res.json()) as TicketRow[];
  const orders = ordersRes.ok ? ((await ordersRes.json()) as { number: number; items: { name: string }[] }[]) : [];
  const pre = Number(c.req.query("order")) || null;
  const open = !tickets.length || !!pre;
  return c.html(
    <Layout boot={b} title={`الدعم الفني | ${b.theme.storeName.ar}`} noindex>
      <div class="acct">
        <div class="crumbs" style="margin-top:0"><a href="/account">حسابي</a> › <span>الدعم الفني</span></div>
        <div class="sup-hero">
          <Ic n="headset" />
          <div><h1>الدعم الفني</h1><p>اكتب مشكلتك وسيرد عليك فريقنا هنا{b.theme.whatsapp ? " وعلى واتساب" : ""}.</p></div>
        </div>
        <details class="acct-sec acc-set new-ticket" open={open}>
          <summary><Ic n="edit" /><span>تذكرة جديدة</span><Ic n="down" cls="chev" /></summary>
          <form id="ticket-form" class="stack">
            <label class="fl"><span>نوع المشكلة</span>
              <select class="field" name="category">{TICKET_CATS.map(([v, l]) => <option value={v} selected={pre ? v === "order" : v === "activation"}>{l}</option>)}</select>
            </label>
            {orders.length > 0 && (
              <label class="fl"><span>الطلب المرتبط (اختياري)</span>
                <select class="field" name="orderNumber">
                  <option value="">بدون</option>
                  {orders.map((o) => <option value={String(o.number)} selected={pre === o.number}>#{o.number} · {o.items.map((i) => i.name).join("، ").slice(0, 50)}</option>)}
                </select>
              </label>
            )}
            <label class="fl"><span>العنوان</span><input class="field" name="subject" maxlength={120} required placeholder="مثال: الكود لا يعمل" /></label>
            <label class="fl"><span>اشرح المشكلة</span><textarea class="field" name="body" required maxlength={4000} style="height:120px;padding:10px" placeholder="اكتب التفاصيل، وإن ظهرت رسالة خطأ انسخها هنا" /></label>
            <div class="err" id="ticket-err" role="alert" />
            <button class="btn">إرسال التذكرة</button>
          </form>
        </details>
        <section class="acct-sec">
          <h2>تذاكري</h2>
          {tickets.length === 0 ? (
            <div class="empty-state slim"><div class="es-ic"><Ic n="headset" /></div><p>لا توجد تذاكر بعد</p></div>
          ) : (
            <div class="olist2">
              {tickets.map((t) => (
                <a class="ocard" href={`/account/support/${t.number}`}>
                  <span class={`oic t-${t.status}`}><Ic n={t.status === "closed" ? "check" : t.status === "answered" ? "headset" : "clock"} /></span>
                  <span class="ob">
                    <span class="ot"><b>{t.subject}</b><span class={`status t-${t.status}`}>{t.statusLabel}</span></span>
                    <span class="oi">#{t.number} · {t.categoryLabel}</span>
                    <span class="om"><time>{fmtTime(t.lastMessageAt)}</time>{t.unread ? <em class="dot-badge">رد جديد</em> : <span />}</span>
                  </span>
                </a>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>,
  );
});

app.get("/account/support/:number", async (c) => {
  const num = c.req.param("number");
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), authed(c, `/support/tickets/${encodeURIComponent(num)}`)]);
  if (res.status === 401) return c.redirect(`/login?next=/account/support/${encodeURIComponent(num)}`);
  if (res.status !== 200) return notFound(c, b);
  const t = (await res.json()) as TicketView;
  return c.html(
    <Layout boot={b} title={`تذكرة #${t.number}`} noindex>
      <div class="acct">
        <div class="crumbs" style="margin-top:0"><a href="/account">حسابي</a> › <a href="/account/support">الدعم الفني</a> › <span>#{t.number}</span></div>
        <div class="ticket-head">
          <div>
            <h1>{t.subject}</h1>
            <p>#{t.number} · {t.categoryLabel}{t.orderNumber && <> · <a href={`/account/orders/${t.orderNumber}`}>طلب #{t.orderNumber}</a></>}</p>
          </div>
          <span class={`status t-${t.status}`}>{t.statusLabel}</span>
        </div>
        <div class="thread">
          {t.messages.map((m) =>
            m.authorType === "system" ? (
              <div class="msg sys">{m.body} · {fmtTime(m.createdAt)}</div>
            ) : (
              <div class={`msg ${m.authorType === "customer" ? "me" : "them"}`}>
                <div class="who">{m.authorType === "customer" ? "أنت" : `${m.authorName ?? "فريق الدعم"} · فريق ${b.theme.storeName.ar}`}</div>
                <div class="bubble">{m.body}</div>
                <time>{fmtTime(m.createdAt)}</time>
              </div>
            ),
          )}
        </div>
        <form id="reply-form" class="reply" data-ticket={String(t.number)}>
          <textarea class="field" name="body" required maxlength={4000} placeholder={t.status === "closed" ? "التذكرة مغلقة — اكتب هنا لإعادة فتحها" : "اكتب ردك…"} />
          <div class="err" id="reply-err" role="alert" />
          <div class="reply-actions">
            <button class="btn">إرسال</button>
            {t.status !== "closed" && <button type="button" class="linkbtn" id="close-ticket">تم حل المشكلة، أغلق التذكرة</button>}
          </div>
        </form>
      </div>
    </Layout>,
  );
});

type LoyaltyView = { enabled: boolean; points: number; spendable: number; value: number; rules: { earnPerSar: number; pointValue: number; minRedeem: number; maxRedeemPercent: number }; referral: { code: string; referrerPoints: number; refereePoints: number; invited: number; converted: number } | null; ledger: { delta: number; label: string; note: string | null; createdAt: number }[] };

app.get("/account/points", async (c) => {
  const [{ data: b }, res] = await Promise.all([call<Boot>(c, "/bootstrap"), authed(c, "/loyalty")]);
  if (res.status === 401) return c.redirect("/login?next=/account/points");
  const l = (await res.json()) as LoyaltyView;
  if (!l.enabled) return c.redirect("/account");
  const link = l.referral ? `${origin(c)}/?ref=${l.referral.code}` : "";
  const shareText = l.referral ? `جرّب ${b.theme.storeName.ar} 🎁 سجّل من رابطي واحصل على ${l.referral.refereePoints} نقطة مع أول طلب:\n${link}` : "";
  return c.html(
    <Layout boot={b} title={`نقاطي | ${b.theme.storeName.ar}`} noindex>
      <div class="acct">
        <div class="crumbs" style="margin-top:0"><a href="/account">حسابي</a> › <span>نقاطي</span></div>
        <div class="pts-hero">
          <small>رصيد نقاطك</small>
          <b>{l.points.toLocaleString("en-US")}</b>
          <span>تساوي <Sar v={l.value} /></span>
        </div>
        <section class="acct-sec">
          <h2>كيف تعمل النقاط؟</h2>
          <ol class="how-steps pts-how">
            <li><Ic n="bolt" /><b>اكسب</b><small>{l.rules.earnPerSar} نقطة لكل 1 ريال تدفعه</small></li>
            <li><Ic n="gift" /><b>اجمع</b><small>كل {l.rules.minRedeem} نقطة = <Sar v={l.rules.minRedeem * l.rules.pointValue} /></small></li>
            <li><Ic n="card" /><b>استخدم</b><small>فعّل «استخدم نقاطي» في السلة (حتى {l.rules.maxRedeemPercent}% من الطلب)</small></li>
          </ol>
        </section>
        {l.referral && (
          <section class="acct-sec ref-card">
            <h2>ادعُ أصدقاءك 🎁</h2>
            <p>شارك رابطك: صديقك يحصل على <b>{l.referral.refereePoints} نقطة</b> وأنت تحصل على <b>{l.referral.referrerPoints} نقطة</b> عندما يكمل أول طلب.</p>
            <div class="ref-link"><input class="field" readonly value={link} dir="ltr" id="ref-url" /><button type="button" class="btn" data-copy-text={link}>نسخ</button></div>
            <div class="help-row">
              <a class="btn wa" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener">{raw(ICONS.whatsapp)} مشاركة عبر واتساب</a>
              <button type="button" class="btn ghost" data-share-text={shareText} data-share-url={link}>مشاركة…</button>
            </div>
            <div class="ref-stats"><span>دعوت <b>{l.referral.invited}</b></span><span>اشترى منهم <b>{l.referral.converted}</b></span></div>
          </section>
        )}
        <section class="acct-sec">
          <h2>سجل النقاط</h2>
          {l.ledger.length === 0 ? (
            <div class="empty-state slim"><div class="es-ic"><Ic n="star" /></div><p>لا توجد حركات بعد. أول طلب يبدأ رصيدك!</p></div>
          ) : (
            <div class="ledger">
              {l.ledger.map((x) => (
                <div class="lrow">
                  <span class={`ld ${x.delta > 0 ? "plus" : "minus"}`}>{x.delta > 0 ? "+" : "−"}{Math.abs(x.delta).toLocaleString("en-US")}</span>
                  <span class="lt">{x.label}{x.note && <small>{x.note}</small>}</span>
                  <time>{fmtDate(x.createdAt)}</time>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>,
  );
});

/** Abandoned-cart recovery link: restores the saved cart (+ coupon) into the browser, then opens the cart. */
app.get("/r/:token", async (c) => {
  const r = await call<{ items: unknown[]; coupon: string | null }>(c, `/cart/recover/${encodeURIComponent(c.req.param("token"))}`);
  if (r.status !== 200 || !r.data.items.length) return c.redirect("/cart");
  const js = `localStorage.setItem('yk_cart',${JSON.stringify(JSON.stringify(r.data.items))});${r.data.coupon ? `localStorage.setItem('yk_coupon',${JSON.stringify(r.data.coupon)});` : ""}location.replace('/cart');`;
  return c.html(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex"></head><body style="background:#0B0812;color:#eee;font-family:system-ui;text-align:center;padding:60px">جارٍ استعادة سلتك…<script>${js.replace(/</g, "\\u003c")}</script></body></html>`);
});

app.get("/offline", (c) => c.html(<html lang="ar" dir="rtl"><body style="font-family:system-ui;text-align:center;padding:60px;background:#0B0812;color:#eee">لا يوجد اتصال بالإنترنت حاليًا</body></html>));

async function notFound(c: C, b?: Boot) {
  const boot = b ?? (await call<Boot>(c, "/bootstrap")).data;
  return c.html(
    <Layout boot={boot} title="الصفحة غير موجودة" noindex>
      <div class="empty-state nf">
        <div class="nf-code">404</div>
        <h1>الصفحة غير موجودة</h1>
        <p>ربما تغيّر الرابط أو حُذف المنتج. جرّب البحث أو تصفّح الأقسام.</p>
        <form class="search-hero" action="/search" role="search"><Ic n="search" /><input name="q" type="search" placeholder="ابحث عن منتج…" aria-label="بحث" /><button class="btn" type="submit">بحث</button></form>
        <div class="subcats center">{boot.categories.filter((x) => !x.parentId).map((k) => <a href={catHref(k.slug)}>{k.imageUrl && <img src={k.imageUrl} alt="" loading="lazy" />}{k.name}</a>)}</div>
        <p><a class="btn ghost" href="/">العودة للرئيسية</a></p>
      </div>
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
