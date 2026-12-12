import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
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
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getProducts(true));
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const p = (await req.json().catch(() => null)) as Product | null;
  if (!p || !p.id || !p.name) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const all = await getProducts(true);
  let slug = slugify(p.slug || p.name.en || p.name.ar) || p.id;
  while (all.some((x) => x.slug === slug && x.id !== p.id)) slug = `${slug}-2`;
  p.slug = slug;
  p.images = (p.images || []).filter((u) => /^(\/media\/|https?:\/\/)/.test(u)).slice(0, 12);
  p.minQty = Math.max(1, Math.round(Number(p.minQty) || 1));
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
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id" }, { status: 400 });
  await deleteProduct(id);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
