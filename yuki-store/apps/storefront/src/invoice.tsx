import { raw } from "hono/html";
import type { FC } from "hono/jsx";
import qrcode from "qrcode-generator";

export type InvoiceData = {
  number: number;
  status: string;
  createdAt: number;
  paidAt: number | null;
  customer: { name: string; phone: string; email: string };
  store: { name: string; nameEn: string; logo: string; phone: string; vatNumber: string };
  payment: { method: string; amount: number };
  items: { name: string; option: string | null; details?: string[]; image: string | null; qty: number; unitPrice: number; total: number }[];
  subtotal: number;
  discounts: { label: string; amount: number }[];
  vat: number;
  total: number;
};

/** The Saudi riyal sign, inline so it renders the same in every browser and in the saved PDF. */
const RIYAL = `<svg class="sr" viewBox="0 0 1124 1257" aria-label="ريال" role="img"><path d="M699.6 1113.5c-20.1 44.6-33.4 93-38.4 143.7l424.9-90.3c20.1-44.6 33.4-93 38.4-143.7l-424.9 90.3Z"/><path transform="translate(12 0)" d="M1085.7 895.8c20.1-44.6 33.4-93 38.4-143.7l-330.9 70.4V687.2l292.6-62.2c20.1-44.6 33.4-93 38.4-143.7l-331 70.4V65.1c-50.7 28.5-95.7 66.4-132.3 111.2v400.1l-132.3 28.1V0c-50.7 28.5-95.7 66.4-132.3 111.2v521.6l-296.1 62.9c-20.1 44.6-33.4 93-38.4 143.7l334.6-71.1v170.4L26.3 1019.8C6.2 1064.4-7.1 1112.8-12.1 1163.5L374.3 1081.4c40.9-8.6 74.4-37.4 89.3-75.6L581.4 776v163.4l504.3-107.2-0.0 63.6Z"/></svg>`;

const money = (n: number, neg = false) => raw(`<span class="m"><bdi>${neg ? "−" : ""}${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}</bdi>${RIYAL}</span>`);
const when = (ms: number) => {
  const d = new Date(ms);
  const opt = { timeZone: "Asia/Riyadh" } as const;
  const day = d.toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { ...opt, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = d.toLocaleTimeString("ar-SA-u-nu-latn", { ...opt, hour: "numeric", minute: "2-digit" });
  return `${day} | ${time}`;
};
const phone = (p: string) => (p ? (p.startsWith("+") ? p : `+${p}`) : "");
const qrSvg = (text: string) => {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
};

const CSS = /* css */ `
@page{size:A4;margin:12mm 10mm}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#eef0f3}
body{font-family:"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#1d1f22;font-size:13px;line-height:1.75;-webkit-print-color-adjust:exact;print-color-adjust:exact}
a{color:inherit;text-decoration:none}
bdi{unicode-bidi:isolate}
.tools{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:center;padding:12px;background:rgba(238,240,243,.92);backdrop-filter:blur(8px)}
.tools button,.tools a{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 18px;border-radius:10px;border:1px solid #d5d9df;background:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:#1d1f22}
.tools .pri{background:#1d1f22;border-color:#1d1f22;color:#fff}
.tools svg{width:18px;height:18px}
.sheet{width:min(210mm,100%);margin:0 auto 32px;background:#fff;box-shadow:0 10px 40px -20px rgba(0,0,0,.25)}
.band{height:18px;background:#ececec}
.in{padding:28px 7% 36px}
.head{text-align:center;padding-bottom:16px;border-bottom:1px solid #d8d8d8}
.head img{width:52px;height:52px;object-fit:cover;border-radius:10px}
.head h1{font-size:26px;font-weight:500;margin-top:6px;letter-spacing:.01em}
.row{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding:16px 2px;border-bottom:1px solid #e3e3e3}
.row b{font-weight:700}
.meta{font-size:12px;color:#3a3d42;text-align:left}
.meta small{color:#6b7078}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:16px 2px;border-bottom:1px solid #e3e3e3;margin:0 2%}
.ttl{display:inline-block;font-weight:700;text-decoration:underline;text-underline-offset:4px;margin-bottom:4px}
.parties p{font-weight:600;font-size:12.5px}
.ltr{direction:ltr;unicode-bidi:isolate;display:inline-block}
.pay{padding:14px 2px;margin:0 2%;border-bottom:1px solid #e3e3e3}
.pay dl{display:grid;grid-template-columns:110px auto;gap:2px 10px;max-width:340px;margin-top:2px}
.pay dt{font-weight:700}.pay dd{font-weight:700}
.tbl{width:100%;border-collapse:collapse;margin-top:22px;font-size:12.5px}
.tbl thead th{background:#f4f4f4;font-weight:700;text-align:start;padding:10px 12px;font-size:13px}
.tbl thead th.n{text-align:center;width:70px}.tbl thead th.p{text-align:left;width:96px}
.tbl tbody td{padding:12px;border-bottom:3px solid #f0f0f0;vertical-align:top}
.tbl td.n{text-align:center;font-weight:700}.tbl td.p{text-align:left;font-weight:700;white-space:nowrap}
.prod{display:flex;gap:12px;align-items:flex-start}
.prod img{width:84px;height:84px;object-fit:cover;border-radius:6px;flex:none;background:#f3f3f3}
.prod b{display:block;font-weight:700;line-height:1.6}
.prod small{display:block;color:#5d6168;margin-top:2px}
.det{margin:6px 0 0;padding-inline-start:16px;color:#3a3d42;font-size:12px;line-height:1.75}.det li{margin:1px 0}
.sum{width:100%;border-collapse:collapse;font-size:13px}
.sum td{padding:12px;font-weight:700}
.sum td:last-child{text-align:left;white-space:nowrap}
.sum tr.sub td{border-top:6px solid #e8e8e8}
.sum tr.disc td:last-child{color:#0f7b3f}
.sum tr.tot td{background:#efefef;font-size:14px}
.m{display:inline-flex;align-items:center;gap:4px;direction:ltr}
.sr{width:.95em;height:1.05em;fill:currentColor;flex:none}
.foot{display:grid;grid-template-columns:1.4fr auto 1fr;gap:20px;align-items:center;margin-top:34px;padding:0 2%}
.contact{font-weight:700;font-size:12.5px;line-height:1.9}.contact div{white-space:nowrap}
.qr{text-align:center}
.qr svg{width:86px;height:86px;display:block;margin:0 auto 6px}
.qr b{display:block;font-size:12px;max-width:180px;margin:0 auto}
.thanks{margin-top:26px;background:#ececec;text-align:center;padding:6px 10px;font-size:12.5px}
.vat{font-size:11.5px;color:#4b5058;margin-top:2px}
@media (max-width:640px){.contact div{white-space:normal}.in{padding:22px 16px 28px}.parties{grid-template-columns:1fr;gap:12px}.foot{grid-template-columns:1fr;text-align:center}.prod img{width:56px;height:56px}.tbl thead th.p,.tbl td.p{width:auto}}
@media print{html{background:#fff}.tools{display:none}.sheet{box-shadow:none;width:auto;margin:0}.in{padding:16px 4% 6px}.head{padding-bottom:10px}.row,.parties,.pay{padding-top:11px;padding-bottom:11px}.tbl{margin-top:14px}.sum td{padding:9px 12px}.foot{margin-top:20px}.thanks{margin-top:14px}.tbl tr,.sum tr,.foot{break-inside:avoid}}
`;

export const InvoicePage: FC<{ inv: InvoiceData; origin: string; selfUrl: string; orderUrl: string; policy?: { title: string; url: string } | null; autoPrint: boolean }> = ({ inv, origin, selfUrl, orderUrl, policy, autoPrint }) => {
  const logo = inv.store.logo ? (/^https?:/.test(inv.store.logo) ? inv.store.logo : origin + inv.store.logo) : "";
  const storeLine = inv.store.nameEn ? `${inv.store.name} | ${inv.store.nameEn}` : inv.store.name;
  const qrTarget = policy?.url ?? selfUrl;
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="robots" content="noindex,nofollow" />
        <title>{`فاتورة طلب #${inv.number} — ${inv.store.name}`}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <style>{raw(CSS)}</style>
      </head>
      <body>
        <div class="tools">
          <button class="pri" type="button" onclick="window.print()">
            {raw('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>')}
            تحميل PDF
          </button>
          <a href={orderUrl}>العودة للطلب</a>
        </div>
        <main class="sheet">
          <div class="band" />
          <div class="in">
            <div class="head">
              {logo && <img src={logo} alt={inv.store.name} width={52} height={52} />}
              <h1>فاتورة</h1>
            </div>

            <div class="row">
              <div>
                <b>تفاصيل الطلب</b>
                <div><b>رقم الطلب : <bdi>{inv.number}</bdi></b></div>
              </div>
              <div class="meta">
                <div><small>تاريخ الطلب: </small>{when(inv.createdAt)}</div>
                {inv.paidAt && <div><small>تاريخ الدفع: </small>{when(inv.paidAt)}</div>}
              </div>
            </div>

            <div class="parties">
              <div>
                <span class="ttl">مصدرة من :</span>
                <p>المتجر الإلكتروني: {storeLine}</p>
                <p>المملكة العربية السعودية</p>
                {inv.store.phone && <p><span class="ltr">{phone(inv.store.phone)}</span></p>}
                <p><span class="ltr">{origin.replace(/^https?:\/\//, "")}</span></p>
                {inv.store.vatNumber && <p class="vat">الرقم الضريبي: <bdi>{inv.store.vatNumber}</bdi></p>}
              </div>
              <div>
                <span class="ttl">مصدرة إلى :</span>
                <p>{inv.customer.name}</p>
                {inv.customer.phone && <p><span class="ltr">{phone(inv.customer.phone)}</span></p>}
                {inv.customer.email && <p><span class="ltr">{inv.customer.email}</span></p>}
              </div>
            </div>

            <div class="pay">
              <span class="ttl">تفاصيل الدفع :</span>
              <dl>
                <dt>المبلغ:</dt><dd>{money(inv.payment.amount)}</dd>
                <dt>طريقة الدفع:</dt><dd>{inv.payment.method}</dd>
                <dt>حالة الدفع:</dt><dd>مدفوع ✓</dd>
              </dl>
            </div>

            <table class="tbl">
              <thead>
                <tr><th>المنتج</th><th class="n">الكمية</th><th class="p">السعر</th><th class="p">المجموع</th></tr>
              </thead>
              <tbody>
                {inv.items.map((i) => (
                  <tr>
                    <td>
                      <div class="prod">
                        {i.image ? <img src={/^https?:/.test(i.image) ? i.image : origin + i.image} alt="" width={84} height={84} /> : null}
                        <div><b>{i.name}</b>{i.option && <small>{i.option}</small>}{i.details && i.details.length > 0 && <ul class="det">{i.details.map((d) => <li>{d}</li>)}</ul>}</div>
                      </div>
                    </td>
                    <td class="n">{i.qty}</td>
                    <td class="p">{money(i.unitPrice)}</td>
                    <td class="p">{money(i.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table class="sum">
              <tbody>
                <tr class="sub"><td>مجموع السلة</td><td>{money(inv.subtotal)}</td></tr>
                {inv.discounts.map((d) => <tr class="disc"><td>{d.label}</td><td>{money(d.amount, true)}</td></tr>)}
                {inv.vat > 0 && <tr><td>ضريبة القيمة المضافة</td><td>{money(inv.vat)}</td></tr>}
                <tr class="tot"><td>إجمالي الطلب</td><td>{money(inv.total)}</td></tr>
              </tbody>
            </table>

            <div class="foot">
              <div class="contact">
                <div>بيانات التواصل</div>
                <div>المتجر الإلكتروني: {storeLine}</div>
                {inv.store.phone && <div><span class="ltr">{phone(inv.store.phone)}</span> (واتساب)</div>}
              </div>
              <div class="qr">
                {raw(qrSvg(qrTarget))}
                <b>{policy ? `للإطلاع على ${policy.title}` : "امسح الرمز لفتح الفاتورة"}</b>
              </div>
              <div />
            </div>
          </div>
          <div class="thanks">شكراً لشرائك من المتجر . نتمنى لك يوماً رائعاً !</div>
        </main>
        {autoPrint && <script>{raw(`addEventListener('load',()=>setTimeout(()=>print(),400))`)}</script>}
      </body>
    </html>
  );
};
