import { NextResponse } from "next/server";
import { requireMe } from "@/lib/auth";
import { inCountry } from "@/lib/perms";
import { deleteOrder, getOrder, getProducts, listOrders, saveOrder, saveProduct } from "@/lib/shop/data";
import type { OrderStatus, PaymentStatus } from "@/lib/shop/types";

const STATUSES: OrderStatus[] = ["new", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];
const PAYS: PaymentStatus[] = ["pending", "paid", "failed", "refunded"];

export async function GET() {
  const me = await requireMe("orders.view");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json((await listOrders()).filter((o) => inCountry(me, o.country)));
}

/** Update status / payment / tracking / add a note. Cancelling puts the stock back. */
export async function PATCH(req: Request) {
  const me = await requireMe(["orders.view", "orders.manage"]);
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as { id: string; status?: OrderStatus; payStatus?: PaymentStatus; note?: string; tracking?: { carrier: string; number: string; url: string } } | null;
  const o = b && (await getOrder(b.id));
  if (!o || !inCountry(me, o.country)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const by = me.owner ? "المالك" : me.name;
  const now = new Date().toISOString();
  if (b.status && STATUSES.includes(b.status) && b.status !== o.status) {
    const wasOut = o.status === "cancelled" || o.status === "returned";
    const goesOut = b.status === "cancelled" || b.status === "returned";
    if (wasOut !== goesOut) {
      const products = await getProducts(true);
      for (const it of o.items) {
        const p = products.find((x) => x.id === it.productId);
        const x = p?.prices[o.country];
        if (p && x && x.stock >= 0) {
          x.stock = Math.max(0, x.stock + (goesOut ? it.qty : -it.qty));
          await saveProduct(p);
        }
      }
    }
    o.status = b.status;
    o.history.push({ at: now, status: b.status, note: "", by });
  }
  if (b.payStatus && PAYS.includes(b.payStatus) && b.payStatus !== o.payStatus) {
    o.payStatus = b.payStatus;
    o.history.push({ at: now, status: "payment", note: b.payStatus, by });
  }
  if (b.tracking) {
    const url = /^https?:\/\//i.test(b.tracking.url || "") ? b.tracking.url : "";
    o.tracking = { carrier: String(b.tracking.carrier || "").slice(0, 60), number: String(b.tracking.number || "").slice(0, 60), url };
  }
  if (b.note?.trim()) o.history.push({ at: now, status: "note", note: b.note.trim().slice(0, 500), by });
  await saveOrder(o);
  return NextResponse.json(o);
}

export async function DELETE(req: Request) {
  const me = await requireMe("orders.delete");
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  const o = id ? await getOrder(id) : null;
  if (o && inCountry(me, o.country)) await deleteOrder(o.id);
  return NextResponse.json({ ok: true });
}
