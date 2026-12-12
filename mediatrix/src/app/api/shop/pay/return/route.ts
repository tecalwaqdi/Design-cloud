import { NextResponse } from "next/server";
import { getOrder, getSettings, saveOrder } from "@/lib/shop/data";
import { checkPayment } from "@/lib/shop/payments";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const o = await getOrder(url.searchParams.get("order") || "");
  if (!o) return NextResponse.redirect(new URL("/", req.url));
  const back = new URL(`/${o.lang}/shop/${o.country}/order/${o.id}`, req.url);
  if (o.payStatus !== "paid") {
    const s = await getSettings();
    const r = await checkPayment(s, o, url.searchParams);
    const now = new Date().toISOString();
    if (r === "paid") {
      o.payStatus = "paid";
      if (o.status === "new") {
        o.status = "confirmed";
        o.history.push({ at: now, status: "confirmed", note: "تأكيد تلقائي بعد الدفع" });
      }
      o.history.push({ at: now, status: "payment", note: "تم الدفع" });
    } else if (r === "failed") {
      o.payStatus = "failed";
      o.history.push({ at: now, status: "payment", note: "فشل الدفع" });
    }
    await saveOrder(o);
  }
  if (o.payStatus !== "paid") back.searchParams.set("pay", o.payStatus);
  return NextResponse.redirect(back);
}
