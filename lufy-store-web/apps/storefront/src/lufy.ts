/**
 * LUFY STORE design layer — "Neon Cinema".
 * Loaded after app/ux/pro CSS and scoped to body.lufy, so it re-skins the shared markup with LUFY's own identity:
 * glass floating header, cinematic hero with aurora glow, category tiles, glass product cards, timeline steps.
 */
export const LUFY_CSS = /* css */ `
body.lufy{
  --glass:color-mix(in srgb,var(--card) 62%,transparent);
  --glow:color-mix(in srgb,var(--primary) 55%,transparent);
  --gold:#E7C26B;
  --r:22px;
  background:
    radial-gradient(1200px 600px at 85% -10%,color-mix(in srgb,var(--primary) 22%,transparent),transparent 60%),
    radial-gradient(900px 500px at -10% 30%,color-mix(in srgb,var(--accent) 12%,transparent),transparent 60%),
    var(--bg);
  background-attachment:fixed;
  letter-spacing:0;
}
body.lufy main.container{max-width:1240px}

/* ── Announcement ── */
body.lufy .announce{background:linear-gradient(90deg,#4C1D95,var(--primary),#4C1D95);color:#fff;font-weight:600;border-bottom:1px solid rgba(255,255,255,.08)}

/* ── Floating glass header ── */
body.lufy header.site{background:transparent;border:0;padding:10px 0 0}
body.lufy header.site>.container{background:var(--glass);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);
  border:1px solid color-mix(in srgb,var(--primary) 28%,transparent);border-radius:999px;box-shadow:0 10px 40px -18px var(--glow),inset 0 1px 0 rgba(255,255,255,.06);max-width:1240px;margin:0 12px}
@media(min-width:1264px){body.lufy header.site>.container{margin:0 auto}}
body.lufy header.site .bar{height:62px;padding:0 4px}
body.lufy .logo img{height:42px;width:42px;border-radius:50%;box-shadow:0 0 0 2px color-mix(in srgb,var(--primary) 60%,transparent),0 0 22px var(--glow)}
body.lufy .lf-word{display:flex;flex-direction:column;line-height:1.05}
body.lufy .lf-word b{font-family:Inter,var(--font),sans-serif;font-weight:800;font-size:16px;letter-spacing:.06em;
  background:linear-gradient(90deg,#fff,color-mix(in srgb,var(--accent) 80%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent}
body.lufy .lf-word small{font-size:11px;opacity:.65;font-weight:500}
body.lufy .lf-nav{display:none;gap:4px;margin-inline-start:18px}
body.lufy .lf-nav a{padding:8px 14px;border-radius:999px;font-size:14px;font-weight:500;opacity:.82;transition:.2s}
body.lufy .lf-nav a:hover{opacity:1;background:color-mix(in srgb,var(--primary) 18%,transparent)}
@media(min-width:900px){body.lufy .lf-nav{display:flex}}
body.lufy .hicon{border-radius:50%;background:color-mix(in srgb,var(--fg) 6%,transparent);width:40px;height:40px;transition:.2s}
body.lufy .hicon:hover{background:color-mix(in srgb,var(--primary) 30%,transparent)}
body.lufy .hicon .badge{background:var(--gold);color:#1a1205}
body.lufy .searchbar input{border-radius:999px;background:color-mix(in srgb,var(--bg) 70%,transparent);border-color:color-mix(in srgb,var(--primary) 35%,transparent)}

/* ── Hero ── */
.lf-hero{position:relative;display:grid;grid-template-columns:1fr;gap:28px;align-items:center;margin:22px 0 8px;padding:34px 22px;border-radius:32px;overflow:hidden;isolation:isolate;
  background:linear-gradient(160deg,color-mix(in srgb,var(--card) 90%,transparent),color-mix(in srgb,var(--bg) 85%,transparent));
  border:1px solid color-mix(in srgb,var(--primary) 30%,transparent);box-shadow:0 30px 80px -40px var(--glow)}
@media(max-width:859px){.lf-hero{padding:28px 20px 22px;gap:14px}.lf-orb{order:-1;width:150px}.lf-orb .r2::before{display:none}}
@media(min-width:860px){.lf-hero{grid-template-columns:1.25fr .9fr;padding:56px 56px;margin-top:28px}}
.lf-aurora{position:absolute;inset:0;z-index:-1;overflow:hidden}
.lf-aurora i{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;animation:lfFloat 14s ease-in-out infinite}
.lf-aurora i:nth-child(1){width:380px;height:380px;background:var(--primary);top:-140px;inset-inline-end:-80px}
.lf-aurora i:nth-child(2){width:300px;height:300px;background:#4C1D95;bottom:-160px;inset-inline-start:-60px;animation-delay:-5s}
.lf-aurora i:nth-child(3){width:160px;height:160px;background:var(--gold);opacity:.18;top:40%;inset-inline-start:45%;animation-delay:-9s}
@keyframes lfFloat{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(30px,-24px) scale(1.12)}}
.lf-aurora::after{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(ellipse at center,#000 30%,transparent 75%)}
.lf-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:600;background:color-mix(in srgb,var(--primary) 18%,transparent);border:1px solid color-mix(in srgb,var(--primary) 45%,transparent)}
.lf-pill i{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 10px #34d399;animation:lfPulse 2s infinite}
@keyframes lfPulse{50%{opacity:.35}}
.lf-hero h1{font-size:clamp(30px,6.2vw,54px);line-height:1.18;margin:16px 0 12px;font-weight:800}
.lf-hero h1 em{font-style:normal;background:linear-gradient(90deg,var(--accent),var(--primary) 55%,var(--gold));-webkit-background-clip:text;background-clip:text;color:transparent}
.lf-hero p{opacity:.78;font-size:clamp(15px,2.2vw,17px);max-width:520px;margin:0 0 22px}
.lf-cta{display:flex;flex-wrap:wrap;gap:10px}
body.lufy .lf-btn{border-radius:999px;padding:14px 28px;font-weight:700;background:linear-gradient(135deg,var(--primary),#6D28D9);box-shadow:0 12px 30px -10px var(--glow);color:#fff;border:0}
body.lufy .lf-btn2{border-radius:999px;padding:14px 22px;display:inline-flex;gap:8px;align-items:center}
body.lufy .lf-btn2 svg{width:18px;height:18px}
.lf-stats{list-style:none;display:flex;flex-wrap:wrap;gap:10px;padding:0;margin:24px 0 0}
.lf-stats li{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:14px;background:color-mix(in srgb,var(--fg) 5%,transparent);border:1px solid var(--line);font-size:13px;font-weight:600}
.lf-orb{position:relative;justify-self:center;width:min(52vw,300px);aspect-ratio:1;display:grid;place-items:center}
.lf-orb img,.lf-orb b{width:58%;height:58%;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px color-mix(in srgb,var(--primary) 70%,transparent),0 0 60px var(--glow),0 0 120px color-mix(in srgb,var(--primary) 30%,transparent);position:relative;z-index:2;animation:lfBob 6s ease-in-out infinite}
.lf-orb span{position:absolute;inset:0;border-radius:50%;border:1px solid color-mix(in srgb,var(--primary) 40%,transparent)}
.lf-orb .r1{inset:6%;border-style:dashed;animation:lfSpin 30s linear infinite}
.lf-orb .r2{inset:-4%;border-color:color-mix(in srgb,var(--gold) 30%,transparent);animation:lfSpin 50s linear infinite reverse}
.lf-orb .r2::before{content:"";position:absolute;top:8%;inset-inline-start:14%;width:10px;height:10px;border-radius:50%;background:var(--gold);box-shadow:0 0 14px var(--gold)}
.lf-orb .r3{inset:18%;background:radial-gradient(circle,color-mix(in srgb,var(--primary) 30%,transparent),transparent 70%);border:0}
@keyframes lfSpin{to{transform:rotate(360deg)}}
@keyframes lfBob{50%{transform:translateY(-8px)}}
@media(prefers-reduced-motion:reduce){.lf-aurora i,.lf-orb *{animation:none!important}}

/* ── Category tiles (replace circles) ── */
.lf-tiles{display:grid;grid-auto-flow:column;grid-auto-columns:min(78%,300px);gap:14px;overflow-x:auto;padding:18px 2px 6px;scrollbar-width:none}
.lf-tiles::-webkit-scrollbar{display:none}
.lf-tile{position:relative;height:150px;border-radius:var(--r);overflow:hidden;display:block;border:1px solid color-mix(in srgb,var(--primary) 25%,transparent);background:var(--card);transition:transform .3s,box-shadow .3s}
.lf-tile img{width:100%;height:100%;object-fit:cover;object-position:center 60%;transition:transform .6s}
.lf-tile .ph{display:grid;place-items:center;height:100%;font-size:40px;color:var(--primary)}
.lf-tile::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(8,5,16,.92),rgba(8,5,16,.15) 60%)}
.lf-tile .nm{position:absolute;inset-inline:14px;bottom:12px;z-index:2;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:15px}
.lf-tile .nm i{font-style:normal;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--primary);font-size:14px;transition:.3s}
.lf-tile:hover{transform:translateY(-4px);box-shadow:0 18px 40px -20px var(--glow)}
.lf-tile:hover img{transform:scale(1.08)}
.lf-tile:hover .nm i{transform:translateX(-4px)}

/* ── Trust strip: one glass bar ── */
body.lufy .trust-strip{background:var(--glass);border:1px solid var(--line);border-radius:var(--r);padding:6px;gap:0;backdrop-filter:blur(10px)}
body.lufy .trust-strip>div{background:none;border:0;border-inline-end:1px solid var(--line);border-radius:0}
body.lufy .trust-strip>div:last-child{border-inline-end:0}
body.lufy .trust-strip .ic{color:var(--gold)}

/* ── Section heads ── */
body.lufy .sec-head h2{display:flex;flex-direction:column;gap:2px;font-size:clamp(20px,3.2vw,26px)}
body.lufy .sec-head h2::after{display:none}
.lf-eyebrow{direction:ltr;unicode-bidi:isolate;font-family:Inter,sans-serif;font-size:11px;font-weight:700;letter-spacing:.22em;color:var(--accent);opacity:.9}
body.lufy .sec-head .all{border:1px solid color-mix(in srgb,var(--primary) 40%,transparent);border-radius:999px;padding:6px 14px;font-size:13px}
body.lufy .sec-head .arrow{border-radius:50%;background:var(--glass);border:1px solid var(--line)}

/* ── Product card ── */
body.lufy .lf-card{background:linear-gradient(180deg,color-mix(in srgb,var(--card) 95%,transparent),color-mix(in srgb,var(--bg) 92%,transparent));
  border:1px solid color-mix(in srgb,var(--fg) 8%,transparent);border-radius:var(--r);padding:8px;position:relative;transition:transform .3s,border-color .3s,box-shadow .3s}
body.lufy .lf-card::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;background:linear-gradient(140deg,var(--primary),transparent 40%,transparent 60%,var(--gold));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:0;transition:opacity .3s;pointer-events:none}
body.lufy .lf-card:hover{transform:translateY(-5px);box-shadow:0 24px 50px -28px var(--glow)}
body.lufy .lf-card:hover::before{opacity:1}
body.lufy .lf-card .img{border-radius:16px;overflow:hidden;aspect-ratio:1;background:#0d0a17}
body.lufy .lf-card .flag{border-radius:999px;background:var(--gold);color:#1a1205;font-weight:700}
body.lufy .lf-card .flag.fast{background:#22c55e;color:#04150a}
body.lufy .lf-card .body{padding:12px 6px 4px}
body.lufy .lf-card .name{font-weight:600;font-size:14.5px;line-height:1.5;min-height:3em}
.lf-buy{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin-top:10px}
body.lufy .lf-card .price{display:flex;flex-direction:column;gap:0;margin:0}
body.lufy .lf-card .price b{font-size:18px;color:#fff;font-weight:800}
body.lufy .lf-card .price s{font-size:12px;opacity:.5}
body.lufy .lf-card .addbtn{width:auto;flex:none;display:inline-flex;align-items:center;gap:6px;padding:10px 14px;border-radius:14px;margin:0;
  background:linear-gradient(135deg,var(--primary),#6D28D9);color:#fff;border:0;font-weight:700;font-size:13px;box-shadow:0 8px 20px -10px var(--glow)}
body.lufy .lf-card .addbtn svg{width:18px;height:18px;stroke:#fff;color:#fff}
body.lufy .lf-card .addbtn.added{background:#22c55e}
body.lufy .lf-card{container-type:inline-size}
@container (max-width:230px){body.lufy .lf-card .addbtn{width:42px;height:42px;padding:0;justify-content:center;border-radius:50%;font-size:0}body.lufy .lf-card .addbtn span{display:none}body.lufy .lf-card .price b{font-size:16px}}

/* ── How it works: timeline ── */
body.lufy .lf-how .how-steps{position:relative}
@media(min-width:700px){body.lufy .lf-how .how-steps::before{content:"";position:absolute;top:46px;inset-inline:16%;height:2px;background:linear-gradient(90deg,transparent,var(--primary),var(--gold),var(--primary),transparent);opacity:.6}}
body.lufy .lf-how .how-steps li{background:var(--glass);border:1px solid var(--line);border-radius:var(--r);position:relative}
body.lufy .lf-how .how-steps .n{background:linear-gradient(135deg,var(--primary),#6D28D9);color:#fff;border-radius:50%;box-shadow:0 0 16px var(--glow)}

/* ── Reviews / FAQ ── */
body.lufy .testimonials,body.lufy .faq{border-radius:var(--r)}
body.lufy .faq details,body.lufy details.faq-item{border-radius:18px;background:var(--glass)}

/* ── Footer ── */
body.lufy footer.site{background:linear-gradient(180deg,transparent,color-mix(in srgb,#000 55%,var(--bg)));border-top:1px solid color-mix(in srgb,var(--primary) 25%,transparent);margin-top:48px}
body.lufy .f-cta{background:linear-gradient(120deg,#4C1D95,var(--primary));border:0;border-radius:28px;box-shadow:0 24px 60px -30px var(--glow)}
body.lufy .f-cta-ic{background:rgba(255,255,255,.15);color:#fff}
body.lufy .f-cta .btn.wa{border-radius:999px;background:#fff;color:#14532d}
body.lufy .f-brand img{border-radius:50%;box-shadow:0 0 24px var(--glow)}
body.lufy .f-brand .lf-word b{font-size:20px}
body.lufy footer h4{color:var(--accent);letter-spacing:.02em}

/* ── Product page & cart touches ── */
body.lufy #buybox,body.lufy .buybox,body.lufy .pbox{border-radius:var(--r)}
body.lufy .btn{border-radius:14px}
body.lufy .gallery .slides img{border-radius:var(--r)}
body.lufy .waw-btn{box-shadow:0 10px 30px -8px rgba(34,197,94,.6)}
/* Category shortcuts at the top of the home page: all visible at once, no scrolling */
body.lufy .lf-tiles{grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));overflow:visible;gap:10px;padding:16px 0 4px}
body.lufy .lf-tile{height:auto;aspect-ratio:1/1.05;border-radius:18px}
body.lufy .lf-tile .nm{inset-inline:10px;bottom:9px;font-size:13px;line-height:1.35;align-items:flex-end}
body.lufy .lf-tile .nm i{width:24px;height:24px;font-size:12px;flex:none}
@media(min-width:700px){body.lufy .lf-tiles{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;padding-top:24px}body.lufy .lf-tile{aspect-ratio:16/10}body.lufy .lf-tile .nm{font-size:16px;inset-inline:16px;bottom:14px}}
`;
