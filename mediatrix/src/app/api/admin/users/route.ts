import { NextResponse } from "next/server";
import { hashPassword, listUsers, getUser, removeUser, requireMe, saveUser, type AdminUser } from "@/lib/auth";
import { ALL_PERMS, allCountries, type MeView, type Perm } from "@/lib/perms";
import { getSettings } from "@/lib/shop/data";

/*
 * Staff accounts. Only the owner, or a staff member with "users.manage" and access to every
 * country, can manage them, and nobody can hand out a permission they don't hold themselves.
 */

const view = ({ passwordHash: _h, ...u }: AdminUser) => (void _h, u);

async function manager(): Promise<MeView | null> {
  const me = await requireMe("users.manage");
  return me && (me.owner || allCountries(me)) ? me : null;
}

export async function GET() {
  if (!(await manager())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json((await listUsers()).map(view));
}

export async function PUT(req: Request) {
  const me = await manager();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as (Partial<AdminUser> & { password?: string }) | null;
  if (!b) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const prev = b.id ? await getUser(b.id) : null;
  if (b.id && !prev) return NextResponse.json({ error: "not found" }, { status: 404 });

  const username = String(b.username ?? prev?.username ?? "").trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return NextResponse.json({ error: "اسم المستخدم: ٣ أحرف إنجليزية أو أرقام على الأقل، بدون مسافات" }, { status: 400 });
  const all = await listUsers();
  if (all.some((u) => u.username === username && u.id !== prev?.id)) return NextResponse.json({ error: "اسم المستخدم مستخدم من قبل" }, { status: 400 });

  const ids = (await getSettings()).countries.map((c) => c.id);
  const countries = (Array.isArray(b.countries) ? b.countries : (prev?.countries ?? [])).map(String);
  const scope = countries.includes("*") ? ["*"] : countries.filter((c) => ids.includes(c));
  if (!scope.length) return NextResponse.json({ error: "اختر دولة واحدة على الأقل" }, { status: 400 });
  const perms = (Array.isArray(b.perms) ? b.perms : (prev?.perms ?? [])).filter((p): p is Perm => ALL_PERMS.includes(p as Perm) && me.perms.includes(p as Perm));
  // site-wide areas make no sense for a single-country account
  const scoped = scope.includes("*") ? perms : perms.filter((p) => !["site.manage", "messages.view", "backups.manage", "users.manage", "payments.manage", "policies.manage", "appearance.manage", "categories.manage", "products.manage"].includes(p));

  const password = typeof b.password === "string" ? b.password : "";
  if (!prev && password.length < 8) return NextResponse.json({ error: "كلمة المرور ٨ أحرف على الأقل" }, { status: 400 });
  if (password && password.length < 8) return NextResponse.json({ error: "كلمة المرور ٨ أحرف على الأقل" }, { status: 400 });

  const enabled = b.enabled === undefined ? (prev?.enabled ?? true) : !!b.enabled;
  const accessChanged = !prev || !!password || prev.enabled !== enabled || prev.username !== username || JSON.stringify(prev.perms) !== JSON.stringify(scoped) || JSON.stringify(prev.countries) !== JSON.stringify(scope);
  const u: AdminUser = {
    id: prev?.id ?? crypto.randomUUID().replace(/-/g, "").slice(0, 16),
    username,
    name: String(b.name ?? prev?.name ?? username).trim().slice(0, 60) || username,
    passwordHash: password ? await hashPassword(password) : prev!.passwordHash,
    countries: scope,
    perms: scoped,
    enabled,
    // bumping the version signs the person out everywhere, so new limits apply at once
    ver: prev ? (accessChanged ? prev.ver + 1 : prev.ver) : 1,
    createdAt: prev?.createdAt ?? new Date().toISOString(),
    lastLogin: prev?.lastLogin ?? "",
  };
  await saveUser(u);
  return NextResponse.json(view(u));
}

export async function DELETE(req: Request) {
  if (!(await manager())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (id) await removeUser(id);
  return NextResponse.json({ ok: true });
}
