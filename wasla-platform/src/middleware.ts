import { NextResponse, type NextRequest } from "next/server";

/** حماية أولية للمسارات الخاصة (التحقق الكامل من الجلسة يتم في الخادم) */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !req.cookies.has("wasla_a")) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  if (pathname.startsWith("/supplier") && pathname !== "/supplier/login" && !req.cookies.has("wasla_s")) {
    return NextResponse.redirect(new URL("/supplier/login", req.url));
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/admin") || pathname.startsWith("/supplier") || pathname.startsWith("/s/")) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = { matcher: ["/admin/:path*", "/supplier/:path*", "/s/:path*"] };
