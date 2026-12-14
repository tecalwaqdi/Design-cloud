import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMe, requireMe } from "@/lib/auth";
import { deleteCategory, getCategories, saveCategory } from "@/lib/shop/data";
import type { Category } from "@/lib/shop/types";

export async function GET() {
  if (!(await getMe())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getCategories(true));
}

/** Replaces the whole category list (keeps order). */
export async function PUT(req: Request) {
  if (!(await requireMe("categories.manage"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const list = (await req.json().catch(() => null)) as Category[] | null;
  if (!Array.isArray(list)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const before = await getCategories(true);
  const keep = new Set(list.map((c) => c.id));
  for (const c of before) if (!keep.has(c.id)) await deleteCategory(c.id);
  for (const [i, c] of list.entries()) {
    const slug = String(c.slug || c.name.en || c.id).toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || c.id;
    await saveCategory({ ...c, slug, sort: i + 1 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json(await getCategories(true));
}
