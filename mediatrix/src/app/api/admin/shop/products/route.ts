import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMe, requireMe } from "@/lib/auth";
import { has, inCountry, allCountries } from "@/lib/perms";
import { deleteProduct, getProducts, saveProduct } from "@/lib/shop/data";
import type { Product } from "@/lib/shop/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export async function GET() {
  if (!(await getMe())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getProducts(true));
}

export async function PUT(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const content = has(me, "products.manage");
  const stock = content || has(me, "stock.manage");
  if (!stock) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as Product | null;
  if (!body || !body.id || !body.name) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const all = await getProducts(true);
  const prev = all.find((x) => x.id === body.id);
  if (!prev && !content) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  // without "products.manage" only prices and stock change; either way only the person's own countries
  const p: Product = content ? { ...body, prices: { ...(prev?.prices ?? {}) } } : structuredClone(prev!);
  for (const [k, x] of Object.entries(body.prices || {})) if (inCountry(me, k)) p.prices[k] = x;
  let slug = slugify(p.slug || p.name.en || p.name.ar) || p.id;
  while (all.some((x) => x.slug === slug && x.id !== p.id)) slug = `${slug}-2`;
  p.slug = slug;
  p.images = (p.images || []).filter((u) => /^(\/media\/|https?:\/\/)/.test(u)).slice(0, 12);
  p.minQty = Math.max(1, Math.round(Number(p.minQty) || 1));
  p.weightKg = Math.min(1000, Math.max(0, Number(p.weightKg) || 0));
  for (const k of Object.keys(p.prices || {})) {
    const x = p.prices[k];
    p.prices[k] = { price: Math.max(0, Number(x.price) || 0), compareAt: Math.max(0, Number(x.compareAt) || 0), stock: Math.round(Number(x.stock)), enabled: !!x.enabled };
    if (!Number.isFinite(p.prices[k].stock)) p.prices[k].stock = -1;
  }
  if (!p.createdAt) p.createdAt = new Date().toISOString();
  await saveProduct(p);
  revalidatePath("/", "layout");
  return NextResponse.json(p);
}

export async function DELETE(req: Request) {
  const me = await requireMe("products.manage");
  if (!me || !allCountries(me)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id" }, { status: 400 });
  await deleteProduct(id);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
