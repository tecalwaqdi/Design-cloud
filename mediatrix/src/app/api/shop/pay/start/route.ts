import { NextResponse } from "next/server";
import { getOrder, getSettings, onlineReady, saveOrder } from "@/lib/shop/data";
import { startPayment } from "@/lib/shop/payments";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const o = await getOrder(url.searchParams.get("order") || "");
  if (!o) return NextResponse.redirect(new URL("/", req.url));
  const back = new URL(`/${o.lang}/shop/${o.country}/order/${o.id}`, req.url);
  const s = await getSettings();
  const country = s.countries.find((c) => c.id === o.country);
  if (o.payStatus === "paid" || !country || !onlineReady(s)) return NextResponse.redirect(back);
  try {
    const ret = new URL(`/api/shop/pay/return?order=${o.id}`, process.env.SITE_URL || req.url).toString();
    const { url: payUrl, ref } = await startPayment(s, o, country.decimals, ret);
    o.payRef = ref;
    o.history.push({ at: new Date().toISOString(), status: "payment", note: `بدء الدفع ${s.payment.provider} ${ref}` });
    await saveOrder(o);
    return NextResponse.redirect(payUrl, 303);
  } catch (e) {
    o.history.push({ at: new Date().toISOString(), status: "payment", note: `تعذّر بدء الدفع: ${(e as Error).message}`.slice(0, 200) });
    await saveOrder(o);
    back.searchParams.set("pay", "error");
    return NextResponse.redirect(back);
  }
}
