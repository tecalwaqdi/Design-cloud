const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (x, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const price = (x) => (x >= 100 ? num(x) : x.toPrecision(5));
const signed = (x, suffix = '') => `<bdi class="${x < 0 ? 'neg' : 'pos'}">${x < 0 ? '−' : '+'}${num(Math.abs(x))}${suffix}</bdi>`;
const when = (t) => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const shell = (body, refresh = '') => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${refresh}<title>وكلاء التداول التجريبي</title><style>
:root{color-scheme:light dark;--bg:light-dark(#f5f6f4,#121513);--card:light-dark(#fff,#1b1f1c);--ink:light-dark(#18201b,#e8ece9);--mute:light-dark(#5b665f,#9aa69e);--line:light-dark(#dfe3df,#2d332f);--pos:light-dark(#0b7a45,#4cc587);--neg:light-dark(#b3261e,#ff8a80)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,"Segoe UI",Tahoma,sans-serif}main{max-width:1000px;margin:auto;padding:20px 16px 48px}
h1{font-size:1.35rem;margin:0}h2{font-size:1.05rem;margin:28px 0 8px}header{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px}
.stats b{display:block;font-size:1.35rem;font-variant-numeric:tabular-nums}.mute,.stats span{color:var(--mute);font-size:.88rem}.pos{color:var(--pos)}.neg{color:var(--neg)}
.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap}th,td{text-align:start;padding:8px 10px;border-bottom:1px solid var(--line)}th{color:var(--mute);font-weight:500;font-size:.85rem}tr:last-child td{border:0}
button,input{font:inherit;padding:9px 16px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:inherit}button{cursor:pointer;font-weight:600}.warn{border-color:var(--neg);margin-top:14px}svg{width:100%;height:180px;display:block}ul{margin:0;padding:0;list-style:none}li{padding:5px 0;border-bottom:1px solid var(--line)}li:last-child{border:0}
</style></head><body><main>${body}</main></body></html>`;

export const loginPage = (error = '') => shell(`<form method="post" action="/login" class="card" style="max-width:360px;margin:12vh auto;display:grid;gap:12px"><h1>وكلاء التداول التجريبي</h1><label for="k">مفتاح الدخول</label><input id="k" name="key" type="password" autocomplete="current-password" required autofocus>${error ? `<div class="neg">${esc(error)}</div>` : ''}<button>دخول</button></form>`);

function chart(curve, base) {
  if (curve.length < 2) return '<p class="mute">يظهر الرسم بعد ساعتين من التشغيل.</p>';
  const v = curve.map((p) => p.value), lo = Math.min(base, ...v), hi = Math.max(base, ...v), span = hi - lo || 1;
  const t0 = curve[0].t, dt = curve.at(-1).t - t0;
  const y = (x) => 170 - ((x - lo) / span) * 160;
  const pts = curve.map((p) => `${(((p.t - t0) / dt) * 1000).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 1000 180" preserveAspectRatio="none" role="img" aria-label="قيمة المحفظة من ${num(v[0])} إلى ${num(v.at(-1))}"><line x1="0" x2="1000" y1="${y(base)}" y2="${y(base)}" stroke="var(--mute)" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/><polyline points="${pts}" fill="none" stroke="var(--pos)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="mute" dir="ltr" style="display:flex;justify-content:space-between"><span>${when(t0)}</span><span>${num(lo, 0)} – ${num(hi, 0)} USDT</span><span>${when(curve.at(-1).t)}</span></div>`;
}

const table = (head, rows, empty) => rows.length
  ? `<div class="card scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : `<div class="card mute">${empty}</div>`;

export function dashboard({ cfg, state, row, equity, now, trades, curve, events }) {
  const pnl = equity - cfg.startCash;
  const stale = !row.last_ok || now - row.last_ok > 15 * 60_000;
  const signal = { buy: 'شراء', hold: 'انتظار', avoid: 'ابتعاد' };
  return shell(`<header><div><h1>وكلاء التداول التجريبي</h1><div class="mute">أموال وهمية، أسعار حقيقية. آخر تشغيل: <bdi>${row.last_ok ? when(row.last_ok) : 'لم يبدأ بعد'}</bdi></div></div>
<form method="post" action="${row.paused ? '/resume' : '/pause'}"><button>${row.paused ? 'استئناف الشراء' : 'إيقاف الشراء'}</button></form></header>
${row.paused ? '<div class="card warn">الشراء موقوف. أوامر البيع ووقف الخسارة ما زالت تعمل.</div>' : ''}
${stale || row.last_error ? `<div class="card warn">${stale ? 'لم يكتمل أي تشغيل خلال آخر 15 دقيقة. ' : ''}${esc(row.last_error ?? '')}</div>` : ''}
<section class="stats"><div class="card"><span>قيمة المحفظة</span><b>${num(equity)}</b><span>USDT</span></div><div class="card"><span>الربح / الخسارة</span><b>${signed(pnl)}</b><span>${signed((pnl / cfg.startCash) * 100, '%')}</span></div><div class="card"><span>المحقق من صفقات مغلقة</span><b>${signed(state.realized)}</b><span>USDT</span></div><div class="card"><span>النقد المتاح</span><b>${num(state.cash)}</b><span>USDT</span></div></section>
<h2>نمو المحفظة</h2><div class="card">${chart(curve, cfg.startCash)}</div>
<h2>المراكز المفتوحة</h2>${table(['العملة', 'القيمة', 'سعر الدخول', 'السعر الآن', 'الوقف', 'الربح'], Object.entries(state.positions).map(([s, p]) => { const now = state.prices[s] ?? p.entry; return [s, num(p.qty * now), price(p.entry), price(now), price(p.stop), signed(p.qty * now - p.cost)]; }), 'لا توجد مراكز مفتوحة. الوكلاء ينتظرون إشارة.')}
<h2>قراءة المحلل</h2>${table(['العملة', 'السعر', 'RSI', 'القرار', 'السبب'], cfg.symbols.filter((s) => state.analysis[s]).map((s) => { const a = state.analysis[s]; return [s, state.prices[s] ? price(state.prices[s]) : '', a.rsi ? num(a.rsi, 0) : '', signal[a.signal], esc(a.reason)]; }), 'لم يبدأ التحليل بعد.')}
<h2>آخر الصفقات المغلقة</h2>${table(['العملة', 'الإغلاق', 'الدخول', 'الخروج', 'الربح', 'السبب'], trades.map((x) => [x.symbol, `<bdi>${when(x.closedAt)}</bdi>`, price(x.entry), price(x.exit), signed(x.pnl), esc(x.reason)]), 'لا توجد صفقات مغلقة بعد.')}
<h2>سجل الوكلاء</h2><div class="card">${events.length ? `<ul>${events.map((e) => `<li><bdi class="mute">${when(e.t)}</bdi> ${esc(e.text)}</li>`).join('')}</ul>` : '<span class="mute">السجل فارغ.</span>'}</div>`, '<meta http-equiv="refresh" content="60">');
}
