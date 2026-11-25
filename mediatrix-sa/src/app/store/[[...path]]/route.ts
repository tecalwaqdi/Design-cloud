import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** mediatrix.sa/store → the Saudi store (STORE_URL). Deep paths and query strings are carried over. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  let store = process.env.STORE_URL || "";
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    store = ((getCloudflareContext().env as unknown as Record<string, string>).STORE_URL || store).trim();
  } catch {}
  if (!store) return NextResponse.redirect(new URL("/ar#contact", req.url), 302);
  const target = new URL(store.replace(/\/$/, "") + (path.length ? "/" + path.map(encodeURIComponent).join("/") : ""));
  req.nextUrl.searchParams.forEach((v, k) => target.searchParams.set(k, v));
  return NextResponse.redirect(target, 302);
}
