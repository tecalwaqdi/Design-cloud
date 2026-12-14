import { NextResponse } from "next/server";
import { checkPassword, clientIp, findUser, loginAllowed, recordLogin, saveUser, verifyHash } from "@/lib/auth";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

/** Owner signs in with the password only; staff add their username. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!loginAllowed(ip)) return NextResponse.json({ error: "محاولات كثيرة، حاول بعد ١٥ دقيقة" }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { username?: unknown; password?: unknown };
  const password = typeof b.password === "string" ? b.password : "";
  const username = typeof b.username === "string" ? b.username.trim() : "";
  let token = "";
  let to = "/admin";
  if (password) {
    if (!username) {
      if (await checkPassword(password)) token = await createSession("owner", 0);
    } else {
      const u = await findUser(username);
      if (u && u.enabled && (await verifyHash(password, u.passwordHash))) {
        token = await createSession(u.id, u.ver);
        await saveUser({ ...u, lastLogin: new Date().toISOString() });
        if (!u.perms.includes("site.manage")) to = "/admin/store";
      }
    }
  }
  recordLogin(ip, !!token);
  if (!token) return NextResponse.json({ error: username ? "اسم المستخدم أو كلمة المرور غير صحيحة" : "كلمة المرور غير صحيحة" }, { status: 401 });
  const res = NextResponse.json({ ok: true, to });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return res;
}
