/**
 * "Pro" design layer: page compositions (drawer, trust strip, how-it-works, FAQ, category hero, chips,
 * auth, account, order timeline, rating summary, docs, footer CTA). Loaded after ux.css; identity stays in
 * the theme variables (--primary, --bg, --card, --fg, --line).
 */
export const PRO_CSS = /* css */ `
[hidden]{display:none!important}
body{background:radial-gradient(900px 420px at 50% -200px,color-mix(in srgb,var(--primary) 9%,transparent),transparent 70%) no-repeat,var(--bg)}
.ic{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;font-style:normal}
.ic svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ic svg[aria-hidden="true"]{fill:currentColor;stroke:none}
.sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;padding:0;margin:-1px;opacity:0}
.linkbtn{background:none;border:0;padding:0;color:var(--primary);font:inherit;font-weight:700;cursor:pointer}
header.site{border-bottom-color:color-mix(in srgb,var(--primary) 16%,var(--line))}
.crumbs{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.crumbs a:hover{color:var(--primary)}
.subtitle{text-align:center;opacity:.65;margin:0 0 18px;font-size:14px}

/* Section titles: centred with a small gold rule */
.sec-head h2{position:relative;padding-bottom:10px;font-size:20px}
.sec-head h2::after{content:"";position:absolute;bottom:0;left:50%;width:34px;height:3px;border-radius:3px;background:var(--gold);transform:translateX(-50%)}
.block{padding:30px 0 6px}

/* Drawer */
.drawer-bg{display:block!important;opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
.drawer-bg.open{opacity:1;visibility:visible}
.drawer{padding:0;display:flex;flex-direction:column;width:min(340px,88vw);transition:transform .38s var(--ease);box-shadow:20px 0 50px -20px #000}
.dr-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--card);z-index:1}
.drawer .dr-brand{display:flex;align-items:center;gap:10px;font-weight:800;padding:0;border:0}
.dr-brand img{width:40px;height:40px;border-radius:10px;object-fit:contain}
.dr-x{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--fg);cursor:pointer;display:flex;align-items:center;justify-content:center}
.dr-search{margin:14px 16px 4px;display:flex;align-items:center;gap:8px;height:44px;border-radius:12px;background:var(--bg);border:1px solid var(--line);padding:0 12px}
.dr-search:focus-within{border-color:var(--primary)}
.dr-search input{flex:1;background:none;border:0;color:var(--fg);font:inherit;outline:0;min-width:0}
.dr-search .ic{opacity:.55}
.drawer h3{margin:18px 18px 6px;font-size:12px;color:color-mix(in srgb,var(--fg) 50%,transparent);font-weight:700}
.dr-links,.dr-cats{padding:0 8px}
.drawer .dr-links a,.drawer .dr-cats a{display:flex;align-items:center;gap:12px;padding:10px;border:0;border-radius:12px;font-weight:600;font-size:15px;transition:background .2s}
.drawer .dr-links a:hover,.drawer .dr-cats a:hover{background:color-mix(in srgb,var(--fg) 6%,transparent)}
.dr-links .ic{color:var(--primary)}
.dr-cats .th{width:38px;height:38px;border-radius:50%;overflow:hidden;background:var(--bg);border:1.5px solid color-mix(in srgb,var(--primary) 60%,transparent);display:flex;align-items:center;justify-content:center;color:var(--primary);flex:0 0 auto}
.dr-cats .th img{width:100%;height:100%;object-fit:cover}
.dr-cats .nm{flex:1}
.go{opacity:.35}.go svg{width:16px;height:16px}
.drawer.open .dr-cats a,.drawer.open .dr-links a{animation:fadeUp .4s var(--ease) both;animation-delay:calc(var(--i,0) * 30ms + 60ms)}
.drawer .dr-help{margin:auto 16px 16px;margin-top:22px;display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;background:color-mix(in srgb,#25D366 11%,transparent);border:1px solid color-mix(in srgb,#25D366 35%,transparent)}
.dr-help .ic{width:40px;height:40px;border-radius:12px;background:#25D366;color:#fff}
.dr-help span{display:flex;flex-direction:column;line-height:1.4}
.dr-help small{opacity:.7;font-size:12px}

/* Trust strip */
.trust-strip{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(148px,1fr);gap:10px;overflow-x:auto;scrollbar-width:none;margin:18px 0 0;padding:2px}
.trust-strip::-webkit-scrollbar{display:none}
.trust-strip>div{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.trust-strip .ic{width:38px;height:38px;border-radius:12px;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)}
.trust-strip span{display:flex;flex-direction:column;line-height:1.35}
.trust-strip b{font-size:13.5px;white-space:nowrap}
.trust-strip small{font-size:11.5px;opacity:.65;white-space:nowrap}

/* How it works */
.how-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.how-steps li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:20px 8px 16px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.how-steps .n{position:absolute;top:8px;inset-inline-start:12px;font-size:12px;font-weight:800;color:color-mix(in srgb,var(--primary) 75%,transparent)}
.how-steps .ic{width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 30% 30%,color-mix(in srgb,var(--primary) 32%,transparent),color-mix(in srgb,var(--primary) 7%,transparent));color:var(--primary);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--primary) 35%,transparent)}
.how-steps .ic svg{width:24px;height:24px}
.how-steps b{font-size:14px}
.how-steps small{font-size:11.5px;opacity:.65;line-height:1.55}

/* FAQ */
.faq-list{display:grid;gap:10px;max-width:820px;margin:0 auto}
.faq details{background:var(--card);border:1px solid var(--line);border-radius:16px;transition:border-color .25s}
.faq details[open]{border-color:color-mix(in srgb,var(--primary) 45%,transparent)}
.faq summary{list-style:none;display:flex;align-items:center;gap:12px;padding:15px 16px;cursor:pointer;font-weight:700;font-size:14.5px}
.faq summary::-webkit-details-marker{display:none}
.faq summary span{flex:1}
.faq summary .ic{width:28px;height:28px;border-radius:50%;background:color-mix(in srgb,var(--fg) 6%,transparent);transition:transform .3s var(--ease),background .3s,color .3s}
.faq summary .ic svg{width:16px;height:16px}
.faq details[open] summary .ic{transform:rotate(180deg);background:var(--primary);color:#111}
.faq p{margin:0;padding:0 16px 16px;opacity:.8;line-height:1.9;font-size:14px;animation:fadeUp .3s var(--ease)}

/* Testimonials & reviews */
.t-head{align-items:flex-end}
.t-score{display:flex;align-items:center;gap:6px;font-size:13px;color:#5b5b5b;margin-top:2px}
.t-score b{color:#171022}
.t-head a{font-weight:700;color:#7a6532;font-size:13px}
.rv-head .who{flex:1;display:flex;flex-direction:column;line-height:1.35;min-width:0}
.rv-head .stars{font-size:12px;white-space:nowrap}
.ver{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;color:#15803d;font-weight:600}
.ver svg{width:13px;height:13px;stroke-width:2.6}
.rv-grid .ver{color:#4ade80}
.rv-date{font-size:11.5px;opacity:.5}
.rv-layout{display:grid;gap:16px}
@media(min-width:900px){.rv-layout{grid-template-columns:300px 1fr;align-items:start}.rsum{position:sticky;top:90px}}
.rsum{display:flex;gap:18px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px}
@media(min-width:900px){.rsum{flex-direction:column;align-items:stretch}}
.rsum-avg{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:96px}
.rsum-avg b{font-size:44px;line-height:1;font-weight:800;color:var(--primary)}
.rsum-avg span{font-size:12px;opacity:.65}
.rsum-bars{flex:1;display:grid;gap:7px}
.bar-row{display:grid;grid-template-columns:10px 14px 1fr 24px;align-items:center;gap:6px;font-size:12px}
.bar-row .ic svg{width:13px;height:13px;fill:var(--primary);stroke:none}
.bar-row i{height:7px;border-radius:7px;background:color-mix(in srgb,var(--fg) 9%,transparent);overflow:hidden;font-style:normal}
.bar-row em{display:block;height:100%;border-radius:7px;background:var(--gold)}
.bar-row small{opacity:.6;text-align:end}

/* Footer */
footer.site{background:linear-gradient(180deg,transparent,rgba(0,0,0,.28))}
.f-cta{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:18px;margin:0 0 30px;border-radius:22px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 16%,var(--card)),var(--card) 70%);border:1px solid color-mix(in srgb,var(--primary) 28%,transparent)}
.f-cta-ic .ic{width:48px;height:48px;border-radius:14px;background:var(--gold);color:#111}
.f-cta-ic .ic svg{width:24px;height:24px}
.f-cta-tx{flex:1;min-width:180px;display:flex;flex-direction:column;line-height:1.5}
.f-cta-tx b{font-size:16px}
.f-cta-tx span{opacity:.7;font-size:13px}
.f-cta .btn{height:46px}
@media(max-width:600px){.f-cta .btn{width:100%}}
.fcols{grid-template-columns:1fr 1fr}
.f-about{grid-column:1/-1}
@media(min-width:700px){.fcols{grid-template-columns:2fr 1fr 1fr}.f-about{grid-column:auto}}
.socials{gap:8px}
.socials a{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;opacity:.85;transition:border-color .2s,color .2s}
.socials a:hover{border-color:var(--primary)}
.socials svg{width:18px;height:18px}
.pay{height:26px;min-width:46px;font-size:11px}

/* Chips (sorting) & sub-categories */
.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:14px 0 16px;padding:2px;align-items:center}
.chips::-webkit-scrollbar,.subcats::-webkit-scrollbar{display:none}
.chips-l{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;flex:0 0 auto;opacity:.7}
.chips-l .ic svg{width:18px;height:18px}
.chip{flex:0 0 auto;height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);display:inline-flex;align-items:center;font-size:13px;font-weight:600;white-space:nowrap;transition:background .2s,border-color .2s,color .2s}
.chip.on{background:var(--primary);border-color:var(--primary);color:#111}
.chip:not(.on):hover{border-color:var(--primary)}
.subcats{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:14px 0 0;padding:2px}
.subcats.center{flex-wrap:wrap;justify-content:center;overflow:visible;margin:18px 0 6px}
.subcats a{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;height:42px;padding-inline:5px 14px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:13px;font-weight:700;transition:border-color .2s}
.subcats a:not(:has(img)){padding-inline-start:14px}
.subcats a:hover{border-color:var(--primary)}
.subcats img{width:32px;height:32px;border-radius:50%;object-fit:cover}
.subcats a.on{border-color:var(--primary);color:var(--primary);background:color-mix(in srgb,var(--primary) 10%,var(--card))}

/* Category hero */
.cat-hero{display:flex;align-items:center;gap:16px;margin:12px 0 0;padding:18px;border-radius:22px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 14%,var(--card)),var(--card) 60%);border:1px solid var(--line);position:relative;overflow:hidden}
.cat-hero::after{content:"";position:absolute;inset-inline-end:-50px;top:-50px;width:170px;height:170px;border-radius:50%;background:radial-gradient(color-mix(in srgb,var(--primary) 12%,transparent),transparent 70%);pointer-events:none}
.cat-hero img{width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid var(--primary);flex:0 0 auto}
.cat-hero h1{margin:0;font-size:22px;line-height:1.35}
.cat-hero p{margin:4px 0 0;opacity:.7;font-size:13.5px}

/* Search */
.search-hero{display:flex;align-items:center;gap:8px;margin:18px auto 0;max-width:640px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:6px;padding-inline-start:14px;transition:border-color .2s,box-shadow .2s}
.search-hero:focus-within{border-color:var(--primary);box-shadow:var(--glow)}
.search-hero .ic{opacity:.55}
.search-hero input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--fg);font:inherit;height:40px}
.search-hero .btn{height:40px;padding:0 18px;box-shadow:none}

/* Empty states & 404 */
.empty-state{text-align:center;padding:40px 0 20px;display:flex;flex-direction:column;align-items:center;gap:6px}
.empty-state.slim{padding:16px 0}
.es-ic .ic{width:76px;height:76px;border-radius:24px;background:var(--card);border:1px solid var(--line);color:var(--primary)}
.es-ic .ic svg{width:34px;height:34px}
.empty-state h1,.empty-state h2{margin:10px 0 0;font-size:20px}
.empty-state p{margin:0;opacity:.7}
.empty-state .btn{margin-top:10px}
.nf-code{font-size:104px;font-weight:800;line-height:1;background:var(--gold);-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:4px}
.nf .search-hero{width:100%;margin:16px 0 0}

/* Product page */
.p-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.pchip{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;background:color-mix(in srgb,var(--fg) 6%,transparent);border:1px solid var(--line)}
.pchip.gold{color:var(--primary);border-color:color-mix(in srgb,var(--primary) 40%,transparent);background:color-mix(in srgb,var(--primary) 10%,transparent)}
.pchip .ic svg{width:14px;height:14px}
.rate-link b{color:var(--primary)}
.rate-link span{opacity:.6}
.price-card{margin:12px 0;padding:14px 16px;border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 10%,var(--card)),var(--card));border:1px solid color-mix(in srgb,var(--primary) 22%,var(--line))}
.price-card .price-box{margin:0 0 2px}
.lead{margin:0 0 14px;opacity:.85;line-height:1.9}
.trust div{padding:10px;gap:10px;border-radius:14px}
.trust .ic{width:36px;height:36px;border-radius:11px;background:color-mix(in srgb,var(--primary) 13%,transparent);color:var(--primary)}
.trust span{display:flex;flex-direction:column;line-height:1.35;min-width:0}
.trust b{color:var(--fg);font-size:13px}
.trust small{font-size:11.5px;opacity:.6}
.recv{list-style:none;margin:0 0 4px;padding:12px 8px;display:flex;justify-content:space-between;gap:6px;border-radius:14px;border:1px dashed color-mix(in srgb,var(--primary) 35%,transparent);font-size:12px;font-weight:600}
.recv li{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;flex:1;position:relative}
.recv li+li::before{content:"←";position:absolute;top:2px;inset-inline-start:-8px;opacity:.35;font-size:13px}
.recv .ic{color:var(--primary)}
.wa-link{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13.5px;font-weight:600;color:#4ade80;padding:4px}
.wa-link svg{width:18px;height:18px;fill:currentColor}
.desc-wrap{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px}
.desc-wrap .fade{bottom:44px;inset-inline:16px;background:linear-gradient(transparent,var(--card))}

/* Auth */
.auth{display:flex;justify-content:center;padding:28px 0 10px}
.auth-card{width:100%;max-width:420px;background:var(--card);border:1px solid var(--line);border-radius:26px;padding:30px 22px 22px;position:relative;overflow:hidden;text-align:center}
.auth-card::before{content:"";position:absolute;inset:0 0 auto;height:150px;background:radial-gradient(260px 120px at 50% 0,color-mix(in srgb,var(--primary) 24%,transparent),transparent);pointer-events:none}
.auth-logo{width:78px;height:78px;margin:0 auto 14px;border-radius:24px;background:var(--bg);display:flex;align-items:center;justify-content:center;box-shadow:var(--glow);position:relative;color:var(--primary)}
.auth-logo img{width:62px;height:62px;border-radius:18px;object-fit:contain}
.auth h1{font-size:21px;margin:0 0 6px;position:relative}
.auth .sub{margin:0 0 22px;opacity:.7;font-size:14px}
.auth .stack{text-align:start}
.auth .btn{height:52px;width:100%}
.phone-field{display:flex;align-items:center;gap:10px;height:56px;padding:0 14px;border-radius:15px;background:var(--bg);border:1.5px solid var(--line);transition:border-color .2s,box-shadow .2s;cursor:text}
.phone-field:focus-within{border-color:var(--primary);box-shadow:var(--glow)}
.phone-field .ic{color:var(--primary)}
.phone-field input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--fg);font:inherit;font-size:18px;letter-spacing:1.5px;text-align:right}
.sent-to{font-size:13.5px;opacity:.9;line-height:1.9;text-align:center}
.otp{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.otp input{height:58px;width:100%;min-width:0;text-align:center;font-size:23px;font-weight:800;border-radius:14px;border:1.5px solid var(--line);background:var(--bg);color:var(--fg);font-family:inherit;caret-color:var(--primary);transition:border-color .15s,box-shadow .2s}
.otp input:focus{outline:0;border-color:var(--primary);box-shadow:var(--glow)}
.otp input.on{border-color:color-mix(in srgb,var(--primary) 65%,transparent)}
.otp.shake{animation:shake .4s}
@keyframes shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.resend{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;font-size:13px;opacity:.85}
.or{display:flex;align-items:center;gap:10px;margin:18px 0;font-size:12px;opacity:.6}
.or::before,.or::after{content:"";flex:1;height:1px;background:var(--line)}
.auth-foot{margin:20px 0 0;font-size:12px;opacity:.6;display:flex;align-items:center;justify-content:center;gap:6px}
.auth-foot .ic svg{width:15px;height:15px}
.auth .err{text-align:center;min-height:0}
.auth .err:empty{display:none}

/* Account */
.acct{max-width:720px;margin:22px auto 0;display:grid;gap:14px}
.acct-hero{display:flex;align-items:center;gap:14px;padding:18px;border-radius:22px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 18%,var(--card)),var(--card) 70%);border:1px solid color-mix(in srgb,var(--primary) 25%,var(--line))}
.avatar.xl{width:58px;height:58px;font-size:24px;background:var(--gold);box-shadow:var(--glow)}
.acct-hero .who{flex:1;min-width:0;display:flex;flex-direction:column}
.acct-hero h1{margin:0;font-size:19px;line-height:1.4}
.acct-hero span[dir]{opacity:.65;font-size:13px;text-align:right}
.icon-btn{width:42px;height:42px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:color .2s,border-color .2s}
.icon-btn:hover{color:#f87171;border-color:#f87171}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.stats>div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px 6px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.stats .ic{color:var(--primary);margin-bottom:2px}
.stats b{font-size:17px;white-space:nowrap}
.stats span{font-size:12px;opacity:.6}
.acct-sec h2{font-size:17px;margin:8px 0 10px}
.olist2{display:grid;gap:10px}
.ocard{display:flex;gap:12px;padding:14px;border-radius:18px;background:var(--card);border:1px solid var(--line);transition:border-color .2s,transform .15s}
.ocard:hover{border-color:color-mix(in srgb,var(--primary) 50%,transparent)}
.ocard:active{transform:scale(.99)}
.oic .ic{width:42px;height:42px;border-radius:13px;background:color-mix(in srgb,var(--primary) 13%,transparent);color:var(--primary)}
.oic.delivered .ic{background:color-mix(in srgb,#22c55e 14%,transparent);color:#4ade80}
.oic.pending_payment .ic{background:color-mix(in srgb,#f59e0b 14%,transparent);color:#fbbf24}
.ob{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.ot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.oi{font-size:13px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.om{display:flex;justify-content:space-between;font-size:12.5px}
.om time{opacity:.55}
.om b{color:var(--primary)}
.ocard .status{font-size:11.5px;padding:2px 10px}
.acc-set{background:var(--card);border:1px solid var(--line);border-radius:18px}
.acc-set summary{list-style:none;display:flex;align-items:center;gap:10px;padding:16px;cursor:pointer;font-weight:700}
.acc-set summary::-webkit-details-marker{display:none}
.acc-set summary span{flex:1}
.acc-set summary>.ic:first-child{color:var(--primary)}
.acc-set .chev{transition:transform .3s var(--ease)}
.acc-set[open] .chev{transform:rotate(180deg)}
.acc-set form{padding:0 16px 16px}
.fl{display:flex;flex-direction:column;gap:6px;font-size:13px}
.fl span{opacity:.7}
.switch{display:flex;align-items:center;gap:10px;cursor:pointer;font-size:14px;position:relative}
.switch input{position:absolute;opacity:0;pointer-events:none}
.switch i{width:44px;height:26px;border-radius:26px;background:color-mix(in srgb,var(--fg) 15%,transparent);position:relative;transition:background .25s;flex:0 0 auto}
.switch i::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .25s var(--ease)}
.switch input:checked+i{background:var(--primary)}
.switch input:checked+i::after{transform:translateX(-18px)}
[dir=ltr] .switch input:checked+i::after{transform:translateX(18px)}
.switch input:focus-visible+i{outline:2px solid var(--primary);outline-offset:2px}

/* Order timeline */
.order-panel{border-radius:22px}
.o-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.timeline{list-style:none;padding:0;margin:6px 0 18px;display:grid;grid-template-columns:repeat(4,1fr)}
.timeline li{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11.5px;text-align:center;position:relative;opacity:.55}
.timeline li::before{content:"";position:absolute;top:15px;inset-inline-start:50%;width:100%;height:2px;background:var(--line)}
.timeline li:last-child::before{display:none}
.timeline li.done::before{background:var(--primary)}
.timeline i{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:13px;background:var(--bg);border:2px solid var(--line);position:relative;z-index:1}
.timeline li.done,.timeline li.now{opacity:1}
.timeline li.done i{background:var(--primary);border-color:var(--primary);color:#111}
.timeline li.done i svg{width:16px;height:16px;stroke:#111;fill:none;stroke-width:3}
.timeline li.now i{border-color:var(--primary);color:var(--primary);animation:pulseRing 1.8s infinite}
@keyframes pulseRing{0%,100%{box-shadow:0 0 0 4px color-mix(in srgb,var(--primary) 20%,transparent)}50%{box-shadow:0 0 0 9px color-mix(in srgb,var(--primary) 5%,transparent)}}

/* Content pages */
.doc{max-width:820px;margin:16px auto 30px;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:26px 22px}
.doc h1{margin:0 0 16px;font-size:24px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.prose{line-height:2;font-size:15px}
.prose h2{font-size:18px;margin:22px 0 6px;color:var(--primary)}
.prose h3{font-size:16px;margin:18px 0 4px}
.prose p{margin:0 0 12px;opacity:.88}
.prose ul,.prose ol{margin:0 0 12px;padding-inline-start:22px}
.prose li{margin:2px 0;opacity:.88}
.prose li::marker{color:var(--primary)}

/* Cart */
.steps2{list-style:none;display:flex;justify-content:center;gap:0;margin:8px auto 20px;padding:0;max-width:460px}
.steps2 li{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;opacity:.5;position:relative}
.steps2 li::before{content:"";position:absolute;top:13px;inset-inline-start:50%;width:100%;height:2px;background:var(--line)}
.steps2 li:last-child::before{display:none}
.steps2 i{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:12px;background:var(--bg);border:2px solid var(--line);position:relative;z-index:1}
.steps2 li.on{opacity:1;color:var(--primary);font-weight:700}
.steps2 li.on i{background:var(--primary);border-color:var(--primary);color:#111;box-shadow:var(--glow)}
.cart-items{display:flex;flex-direction:column;gap:10px}
.ci-head{display:flex;justify-content:space-between;align-items:center;padding:0 4px;font-size:14px}
.ci-head span{opacity:.6;font-size:13px}
.cart-line{position:relative;align-items:flex-start;margin:0;padding:12px;border-radius:18px;gap:12px}
.cart-line img,.cart-line .ph{width:76px;height:76px;border-radius:14px}
.cart-line .nm{display:block;padding-inline-end:30px;line-height:1.5}
.opt-pill{display:inline-block;margin-top:4px;font-size:11.5px;font-weight:700;padding:2px 10px;border-radius:999px;color:var(--primary);background:color-mix(in srgb,var(--primary) 12%,transparent);border:1px solid color-mix(in srgb,var(--primary) 30%,transparent)}
.cl-bot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
.cl-bot .qty{background:var(--bg)}
.cl-bot .qty button{width:32px;height:32px}
.lt{color:var(--primary);font-size:16px;white-space:nowrap}
.cart-line .rm{position:absolute;top:8px;inset-inline-end:8px;width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:color-mix(in srgb,var(--fg) 55%,transparent);padding:0;transition:color .2s,background .2s}
.cart-line .rm:hover{color:#f87171;background:color-mix(in srgb,#f87171 12%,transparent)}
.cart-line .rm .ic svg{width:18px;height:18px}
.keep{display:inline-flex;align-items:center;gap:4px;font-size:13.5px;font-weight:600;color:var(--primary);padding:4px}
.keep .ic svg{width:16px;height:16px;transform:scaleX(-1)}
.cart-wrap .summary{border-radius:20px;padding:18px}
.summary h2{font-size:16px;margin:0 0 12px}
.summary details{border:1px solid var(--line);border-radius:14px;margin:0 0 12px;background:var(--bg)}
.summary details summary{list-style:none;display:flex;align-items:center;gap:8px;padding:11px 12px;cursor:pointer;font-size:13.5px;font-weight:600}
.summary details summary::-webkit-details-marker{display:none}
.summary details summary .ic{color:var(--primary)}
.summary details summary .ic svg{width:18px;height:18px}
.summary details .coupon-row,.summary details textarea,.summary details .problem{margin:0 12px 12px;width:calc(100% - 24px)}
.summary details .coupon-row .btn{height:46px;padding:0 16px}
.summary .row{font-size:14px;padding:5px 0}
.summary .row.disc{color:#4ade80}
.summary .row.total{font-size:19px;margin:8px 0 14px}
.summary .row.total span:last-child{color:var(--primary)}
#checkout{width:100%;height:54px;font-size:16px}
#checkout .ic svg{width:18px;height:18px}
.safe{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;opacity:.65;margin-top:10px}
.safe .ic svg{width:15px;height:15px}
.pays.mini{margin-top:12px;gap:6px}
.pays.mini .pay{height:24px;min-width:42px;font-size:10px}
.cart-bar{position:fixed;inset-inline:0;bottom:0;z-index:46;display:flex;align-items:center;gap:12px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid var(--line);transform:translateY(110%);transition:transform .35s var(--ease)}
.cart-bar.show{transform:none}
.cart-bar div{display:flex;flex-direction:column;line-height:1.2}
.cart-bar span{font-size:12px;opacity:.6}
.cart-bar b{color:var(--primary);font-size:18px}
.cart-bar .btn{flex:1;height:48px}
@media(min-width:900px){.cart-bar{display:none}}

/* Announcement bar */
.announce{background:var(--an-bg,var(--primary));color:var(--an-fg,#111);font-size:13.5px;font-weight:700;padding:0;overflow:hidden;position:relative;z-index:41}
.announce a{color:inherit}
.announce .sep{font-style:normal;opacity:.55;margin:0 14px;font-size:11px}
.announce.static{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;padding:8px 12px;gap:4px 0;text-align:center}
.an-track{display:flex;width:max-content;animation:anMarq var(--an-dur,26s) linear infinite}
.announce.marquee:hover .an-track,.announce.marquee:focus-within .an-track{animation-play-state:paused}
.an-group{display:flex;flex-shrink:0;align-items:center;padding:8px 0}
.an-item{display:inline-flex;align-items:center;white-space:nowrap}
@keyframes anMarq{to{transform:translateX(50%)}}
.an-cpn{display:inline-flex;align-items:center;gap:6px;font:inherit;color:inherit;background:color-mix(in srgb,var(--an-fg,#111) 12%,transparent);border:1.5px dashed color-mix(in srgb,var(--an-fg,#111) 55%,transparent);border-radius:8px;padding:2px 10px;cursor:pointer;margin-inline-start:12px}
.an-cpn .ic svg{width:15px;height:15px}
.announce.marquee .an-cpn{margin:0}
@media (prefers-reduced-motion:reduce){.an-track{animation:none}.an-group[aria-hidden]{display:none}.announce.marquee{overflow-x:auto}}

/* Offer badges */
.flag.offer{top:auto;bottom:10px;inset-inline-start:10px;inset-inline-end:auto;max-width:calc(100% - 20px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:linear-gradient(135deg,#16a34a,#15803d);box-shadow:0 4px 14px -4px #16a34a;font-size:11px}
.pchip.offer{color:#4ade80;border-color:color-mix(in srgb,#4ade80 40%,transparent);background:color-mix(in srgb,#4ade80 10%,transparent)}

/* Support */
.acct-link{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:18px;background:var(--card);border:1px solid var(--line);transition:border-color .2s}
.acct-link:hover{border-color:color-mix(in srgb,var(--primary) 50%,transparent)}
.acct-link>.ic:first-child{width:42px;height:42px;border-radius:13px;background:color-mix(in srgb,var(--primary) 13%,transparent);color:var(--primary)}
.acct-link span{flex:1;display:flex;flex-direction:column;line-height:1.45}
.acct-link small{opacity:.6;font-size:12px}
.dot-badge{font-style:normal;background:#ef4444;color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;min-width:20px;text-align:center}
.help-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.help-row .btn{flex:1;min-width:140px}
.help-row .ic svg{width:18px;height:18px}
.sup-hero{display:flex;align-items:center;gap:14px;padding:18px;border-radius:22px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 16%,var(--card)),var(--card) 70%);border:1px solid color-mix(in srgb,var(--primary) 25%,var(--line))}
.sup-hero>.ic{width:52px;height:52px;border-radius:16px;background:var(--gold);color:#111}
.sup-hero>.ic svg{width:26px;height:26px}
.sup-hero h1{margin:0;font-size:20px}
.sup-hero p{margin:2px 0 0;opacity:.7;font-size:13.5px}
select.field{width:100%}
.status.t-open{background:color-mix(in srgb,#f59e0b 18%,transparent);color:#fbbf24}
.status.t-answered{background:color-mix(in srgb,#22c55e 16%,transparent);color:#4ade80}
.status.t-closed{background:#3f3f46;color:#e4e4e7}
.oic.t-answered .ic{background:color-mix(in srgb,#22c55e 14%,transparent);color:#4ade80}
.oic.t-open .ic{background:color-mix(in srgb,#f59e0b 14%,transparent);color:#fbbf24}
.oic.t-closed .ic{background:color-mix(in srgb,var(--fg) 8%,transparent);color:color-mix(in srgb,var(--fg) 60%,transparent)}
.ticket-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.ticket-head h1{margin:0;font-size:19px;line-height:1.4}
.ticket-head p{margin:4px 0 0;font-size:13px;opacity:.65}
.ticket-head p a{color:var(--primary)}
.thread{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:20px;background:var(--card);border:1px solid var(--line)}
.msg{display:flex;flex-direction:column;max-width:85%;gap:3px}
.msg.me{align-self:flex-start}
.msg.them{align-self:flex-end;align-items:flex-end}
.msg .who{font-size:11.5px;opacity:.6}
.bubble{padding:10px 14px;border-radius:16px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8;font-size:14.5px}
.msg.me .bubble{background:color-mix(in srgb,var(--fg) 8%,transparent);border-start-start-radius:4px}
.msg.them .bubble{background:color-mix(in srgb,var(--primary) 18%,transparent);border:1px solid color-mix(in srgb,var(--primary) 30%,transparent);border-start-end-radius:4px}
.msg time{font-size:11px;opacity:.45}
.msg.sys{align-self:center;max-width:100%;font-size:12px;opacity:.55;padding:2px 10px;border-radius:999px;background:color-mix(in srgb,var(--fg) 5%,transparent)}
.reply{display:flex;flex-direction:column;gap:8px}
.reply textarea{height:96px;padding:10px}
.reply-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.reply-actions .btn{min-width:140px}

/* Loyalty */
.pchip.pts{color:var(--primary);border-color:color-mix(in srgb,var(--primary) 35%,transparent)}
.pts-card>.ic:first-child{background:var(--gold)!important;color:#111!important}
.pts-hero{display:flex;flex-direction:column;align-items:center;gap:2px;padding:26px 18px;border-radius:24px;text-align:center;background:radial-gradient(400px 160px at 50% 0,color-mix(in srgb,var(--primary) 30%,transparent),transparent),var(--card);border:1px solid color-mix(in srgb,var(--primary) 30%,var(--line))}
.pts-hero small{opacity:.65}
.pts-hero b{font-size:46px;line-height:1.1;background:var(--gold);-webkit-background-clip:text;background-clip:text;color:transparent}
.pts-hero span{opacity:.8;font-size:14px}
.pts-how li{padding-top:16px}
.ref-card{padding:18px;border-radius:20px;background:var(--card);border:1px solid var(--line)}
.ref-card h2{margin-top:0}
.ref-card p{margin:0 0 12px;opacity:.85;line-height:1.9}
.ref-link{display:flex;gap:8px}
.ref-link .field{flex:1;min-width:0;font-size:13px}
.ref-link .btn{height:46px;padding:0 18px;box-shadow:none}
.ref-stats{display:flex;gap:16px;margin-top:12px;font-size:13px;opacity:.75}
.ledger{display:flex;flex-direction:column;border-radius:18px;background:var(--card);border:1px solid var(--line);overflow:hidden}
.lrow{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid var(--line)}
.lrow:last-child{border-bottom:0}
.ld{min-width:64px;font-weight:800;direction:ltr;text-align:right}
.ld.plus{color:#4ade80}.ld.minus{color:#f87171}
.lt{flex:1;display:flex;flex-direction:column;font-size:14px}
.lt small{opacity:.55;font-size:12px}
.lrow time{font-size:12px;opacity:.5}
.pts-toggle{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:11px 12px;border-radius:14px;border:1px solid color-mix(in srgb,var(--primary) 35%,var(--line));background:color-mix(in srgb,var(--primary) 7%,transparent);cursor:pointer;font-size:14px;font-weight:600;position:relative}
.pts-toggle input{position:absolute;opacity:0;pointer-events:none}
.pts-toggle i{width:40px;height:24px;border-radius:24px;background:color-mix(in srgb,var(--fg) 15%,transparent);position:relative;flex:0 0 auto;transition:background .25s}
.pts-toggle i::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .25s var(--ease)}
.pts-toggle input:checked+i{background:var(--primary)}
.pts-toggle input:checked+i::after{transform:translateX(-16px)}
.pts-toggle small{opacity:.6;font-weight:400}
.pts-earn{font-size:12.5px;text-align:center;margin:-4px 0 12px;opacity:.8}
.pts-earn b{color:var(--primary)}

.grp-chip{align-self:flex-start;margin-top:6px;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;color:var(--primary);border:1px solid color-mix(in srgb,var(--primary) 45%,transparent);background:color-mix(in srgb,var(--primary) 10%,transparent)}

/* Custom menus */
.dr-menu a.sub{padding:7px 10px 7px 10px;padding-inline-start:60px;font-size:14px;font-weight:500;opacity:.8}
.topnav{display:none}
@media(min-width:900px){
  .topnav{display:flex;flex-wrap:wrap;gap:4px;padding:0 0 10px;margin-top:-4px}
  .tn-item{position:relative}
  .tn-item>a{display:inline-flex;align-items:center;gap:4px;padding:7px 12px;border-radius:10px;font-size:14px;font-weight:600;opacity:.85;transition:background .2s,opacity .2s}
  .tn-item>a:hover,.tn-item:focus-within>a{opacity:1;background:color-mix(in srgb,var(--fg) 6%,transparent);color:var(--primary)}
  .tn-item>a .ic svg{width:14px;height:14px}
  .tn-sub{position:absolute;top:100%;inset-inline-start:0;min-width:210px;padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);display:none;z-index:45}
  .tn-item:hover .tn-sub,.tn-item:focus-within .tn-sub{display:block;animation:fadeUp .2s var(--ease)}
  .tn-sub a{display:block;padding:8px 12px;border-radius:9px;font-size:14px}
  .tn-sub a:hover{background:color-mix(in srgb,var(--primary) 12%,transparent);color:var(--primary)}
}

/* Product: reviews preview near the top */
.rv-peek{margin:0 0 14px;padding:12px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.rv-peek-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:13px}
.rv-peek-head b{font-size:14px}
.rv-peek-head span{opacity:.8;display:inline-flex;align-items:center;gap:4px}
.rv-peek-head a{margin-inline-start:auto;color:var(--primary);font-weight:700}
.rv-peek-rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,78%);gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.rv-peek-rail::-webkit-scrollbar{display:none}
.rv-mini{scroll-snap-align:start;display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--fg) 5%,transparent)}
.rm-top{display:flex;align-items:center;gap:8px;font-size:13px}
.rm-top b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rm-top .stars{font-size:11px}
.avatar.sm{width:26px;height:26px;font-size:12px}
.rm-body{font-size:13px;line-height:1.75;opacity:.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.store-rv{margin-top:14px;background:#F3EFE6;color:#171022;border-radius:22px;padding:18px 14px}
.store-rv h3{margin:0;font-size:18px}

.rv-prod{align-self:flex-start;font-size:12px;font-weight:700;color:var(--primary);padding:2px 10px;border-radius:999px;background:color-mix(in srgb,var(--primary) 10%,transparent);border:1px solid color-mix(in srgb,var(--primary) 30%,transparent)}

/* Cards: calmer add button */
.card .addbtn{height:40px;border-width:1px;background:color-mix(in srgb,var(--primary) 7%,transparent)}

/* WhatsApp chat widget */
.waw{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));left:18px;z-index:45;display:flex;flex-direction:column;align-items:flex-start;gap:12px;transition:bottom .35s var(--ease)}
[dir=ltr] .waw{left:auto;right:18px;align-items:flex-end}
body:has(.bnav) .waw{bottom:calc(78px + env(safe-area-inset-bottom))}
body.has-buybar .waw,body:has(.cart-bar.show) .waw{bottom:calc(84px + env(safe-area-inset-bottom))}
.waw-btn{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#25D366;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 10px 28px rgba(37,211,102,.35),0 4px 12px rgba(0,0,0,.35);position:relative}
.waw-btn::before{content:"";position:absolute;inset:0;border-radius:inherit;animation:wawPulse 2.6s infinite;pointer-events:none}
.waw-ic{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center}
.waw-ic svg{width:24px;height:24px;fill:#fff}
.waw.open .waw-btn::before{animation:none}
@keyframes wawPulse{0%{box-shadow:0 0 0 0 rgba(37,211,102,.5)}70%{box-shadow:0 0 0 14px rgba(37,211,102,0)}100%{box-shadow:0 0 0 0 rgba(37,211,102,0)}}
@media(max-width:767px){.waw-btn{padding:0;width:56px;height:56px;justify-content:center}.waw-lb{display:none}.waw-ic{background:none}.waw-ic svg{width:30px;height:30px}}
.waw-card{width:min(340px,calc(100vw - 36px));border-radius:20px;overflow:hidden;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 60px rgba(0,0,0,.55);transform-origin:bottom left;animation:wawIn .28s var(--ease)}
.waw-card[hidden]{display:none!important}
[dir=ltr] .waw-card{transform-origin:bottom right}
@keyframes wawIn{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
.waw-head{display:flex;align-items:center;gap:10px;padding:14px;background:linear-gradient(135deg,#0b6b5c,#075E54);color:#fff}
.waw-av{position:relative;width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.15);display:flex;align-items:center;justify-content:center;flex:none}
.waw-av img{width:42px;height:42px;border-radius:50%;object-fit:cover}
.waw-av svg{width:24px;height:24px;fill:#fff}
.waw-on{position:absolute;bottom:1px;left:1px;width:11px;height:11px;border-radius:50%;background:#25D366;border:2px solid #075E54}
.waw-who{flex:1;display:flex;flex-direction:column;line-height:1.35;min-width:0}
.waw-who b{font-size:15px}
.waw-who small{font-size:12px;opacity:.85}
.waw-x{border:0;background:rgba(255,255,255,.14);color:#fff;width:30px;height:30px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}
.waw-body{padding:16px 14px;display:flex;flex-direction:column;gap:12px;background-color:color-mix(in srgb,var(--bg) 88%,#0b6b5c);background-image:radial-gradient(color-mix(in srgb,var(--text) 6%,transparent) 1px,transparent 1px);background-size:16px 16px}
.waw-msg{align-self:flex-start;max-width:88%;padding:10px 12px 20px;border-radius:14px;border-start-start-radius:4px;background:var(--card);color:var(--text);font-size:14px;line-height:1.7;position:relative;box-shadow:0 2px 6px rgba(0,0,0,.25);animation:wawIn .4s .1s var(--ease) both}
.waw-msg time{position:absolute;bottom:4px;inset-inline-end:10px;font-size:10px;color:var(--muted)}
.waw-topics{display:flex;flex-direction:column;gap:8px}
.waw-topic{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-radius:12px;background:var(--card);border:1px solid color-mix(in srgb,#25D366 40%,var(--line));color:var(--text);font-size:14px;font-weight:600;text-decoration:none;transition:transform .2s var(--ease),border-color .2s,background .2s}
.waw-topic span{color:#25D366;font-size:16px}
.waw-topic:hover,.waw-topic:focus-visible{border-color:#25D366;background:color-mix(in srgb,#25D366 10%,var(--card));transform:translateX(-3px)}
.waw-start{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 14px 14px;height:46px;border-radius:12px;background:#25D366;color:#fff;font-weight:700;text-decoration:none}
.waw-start svg{width:20px;height:20px;fill:#fff}
@media(prefers-reduced-motion:reduce){.waw-btn::before,.waw-card,.waw-msg{animation:none}}
`;

export const PRO_JS = /* js */ `
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// Drawer: close button, Escape, stagger, scroll lock
const dr=$('.drawer'),db=$('.drawer-bg');
if(dr&&db){const x=$('#drawer-close');x&&x.addEventListener('click',()=>db.click());
$$('.dr-cats a,.dr-links a',dr).forEach((a,i)=>a.style.setProperty('--i',Math.min(i,12)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&dr.classList.contains('open'))db.click()});
new MutationObserver(()=>{document.documentElement.style.overflow=dr.classList.contains('open')?'hidden':''}).observe(dr,{attributes:true,attributeFilter:['class']});
$$('a',dr).forEach(a=>a.addEventListener('click',()=>{if(dr.classList.contains('open'))db.click()}))}
// FAQ: one answer open at a time
$$('.faq-list').forEach(l=>l.addEventListener('toggle',e=>{if(e.target.open)$$('details[open]',l).forEach(d=>{if(d!==e.target)d.open=false})},true));
// Keep the active chip visible inside its scroller (horizontal only)
$$('.chips,.subcats').forEach(s=>{const on=$('.on',s);if(!on||s.scrollWidth<=s.clientWidth)return;const sr=s.getBoundingClientRect(),r=on.getBoundingClientRect();s.scrollLeft+=(r.left+r.width/2)-(sr.left+sr.width/2)});
// Announcement coupon: copy + pre-fill in the cart
$$('[data-coupon]').forEach(b=>b.addEventListener('click',async e=>{e.preventDefault();const c=b.dataset.coupon;try{localStorage.setItem('yk_coupon',c)}catch{}try{await navigator.clipboard.writeText(c)}catch{}window.dispatchEvent(new CustomEvent('yk:toast',{detail:'تم نسخ الكود '+c+' وسيُطبَّق في السلة'}))}));
// Support: new ticket, reply, close
const tf=$('#ticket-form');if(tf){tf.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(tf),er=$('#ticket-err'),bt=$('button',tf);er.textContent='';bt.classList.add('loading');
try{const r=await fetch('/api/v1/store/support/tickets',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({category:f.get('category'),orderNumber:f.get('orderNumber')?Number(f.get('orderNumber')):null,subject:String(f.get('subject')||''),body:String(f.get('body')||'')})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||'تعذّر الإرسال');location.href='/account/support/'+j.number}catch(x){er.textContent=x.message;bt.classList.remove('loading')}})}
const rf2=$('#reply-form');if(rf2){const n=rf2.dataset.ticket,er=$('#reply-err');const post=async(path,body)=>{const r=await fetch('/api/v1/store/support/tickets/'+n+path,{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||'تعذّر الإرسال')};
rf2.addEventListener('submit',async e=>{e.preventDefault();const bt=$('.btn',rf2);er.textContent='';bt.classList.add('loading');try{await post('/messages',{body:String(new FormData(rf2).get('body')||'')});location.reload()}catch(x){er.textContent=x.message;bt.classList.remove('loading')}});
const cl=$('#close-ticket');cl&&cl.addEventListener('click',async()=>{try{await post('/close');location.reload()}catch(x){er.textContent=x.message}});
const th=$('.thread');th&&th.lastElementChild&&th.lastElementChild.scrollIntoView({block:'nearest'})}
// Referral link: remember ?ref= for sign-up; copy/share buttons
const rq=new URLSearchParams(location.search).get('ref');if(rq&&/^[A-Za-z0-9]{4,16}$/.test(rq))document.cookie='yk_ref='+rq.toUpperCase()+';path=/;max-age=2592000;samesite=lax';
$$('[data-copy-text]').forEach(b=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(b.dataset.copyText)}catch(e){const i=$('#ref-url');i&&i.select()}window.dispatchEvent(new CustomEvent('yk:toast',{detail:'تم نسخ الرابط'}))}));
$$('[data-share-text]').forEach(b=>b.addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({text:b.dataset.shareText});else{await navigator.clipboard.writeText(b.dataset.shareText);window.dispatchEvent(new CustomEvent('yk:toast',{detail:'تم نسخ رسالة الدعوة'}))}}catch(e){}}));
// Phone field: tap anywhere focuses the input
$$('.phone-field').forEach(f=>f.addEventListener('click',()=>$('input',f).focus()));

// WhatsApp widget: open/close, page-aware message
(()=>{const w=$('[data-waw]');if(!w)return;const card=$('#waw-card',w),btn=$('[data-waw-toggle]',w);
const set=o=>{if(!card)return;card.hidden=!o;w.classList.toggle('open',o);btn.setAttribute('aria-expanded',String(o));if(o)setTimeout(()=>{const f=$('.waw-topic,.waw-start',card);f&&f.focus({preventScroll:true})},60)};
if(card&&btn){btn.addEventListener('click',e=>{e.stopPropagation();set(card.hidden)});$('[data-waw-close]',w).addEventListener('click',()=>{set(false);btn.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!card.hidden){set(false);btn.focus()}});
document.addEventListener('click',e=>{if(!card.hidden&&!w.contains(e.target))set(false)});}
$$('a[data-topic]',w).forEach(a=>a.addEventListener('click',()=>{const u=new URL(a.href),topic=a.dataset.topic,h1=$('h1');
let m=topic?'مرحبًا، '+topic:'مرحبًا 👋';if(location.pathname.startsWith('/p/')&&h1)m+='\\nالمنتج: '+h1.textContent.trim()+'\\n'+location.href;
u.searchParams.set('text',m);a.href=u.href;set(false)}));
})();
})();
`;
