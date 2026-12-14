import { NextResponse } from "next/server";
import { changePassword, checkPassword, getMe, getUser, hashPassword, saveUser, verifyHash } from "@/lib/auth";

/** Changes the signed-in person's own password. */
export async function POST(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { current, next } = await req.json().catch(() => ({}));
  if (typeof next !== "string" || next.length < 8) return NextResponse.json({ error: "كلمة المرور الجديدة يجب أن تكون ٨ أحرف على الأقل" }, { status: 400 });
  if (me.owner) {
    if (!(await checkPassword(String(current || "")))) return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة" }, { status: 400 });
    await changePassword(next);
    return NextResponse.json({ ok: true });
  }
  const u = await getUser(me.id);
  if (!u || !(await verifyHash(String(current || ""), u.passwordHash))) return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة" }, { status: 400 });
  await saveUser({ ...u, passwordHash: await hashPassword(next) });
  return NextResponse.json({ ok: true });
}
