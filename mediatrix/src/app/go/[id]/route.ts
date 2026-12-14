import { NextResponse } from "next/server";
import { addClick, getContent } from "@/lib/store";
import { getSettings } from "@/lib/shop/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [content, shop] = await Promise.all([getContent(), getSettings()]);
  const country = content.countries.find((c) => c.id === id && c.enabled);
  const referer = req.headers.get("referer") || "";
  const back = new URL(referer || "/", req.url);
  if (!country) return NextResponse.redirect(back);

  // An external store link wins; otherwise the country's page in our own online store.
  // the portal's own ids (e.g. "uk") may differ from the store's ("gb"): match by flag too
  const sc = shop.enabled ? shop.countries.find((c) => c.enabled && (c.id === id || c.flag === country.flag)) : undefined;
  const ext = sc && /^https?:\/\//i.test(sc.externalUrl ?? "") ? sc.externalUrl! : "";
  if (!/^https?:\/\//i.test(country.storeUrl) && !ext) {
    if (!sc) return NextResponse.redirect(back);
    await addClick(id);
    const fromPath = referer ? new URL(referer).pathname : "";
    const cookieLang = /(?:^|;\s*)mtx_lang=(ar|en)/.exec(req.headers.get("cookie") || "")?.[1];
    const lang = /^\/(ar|en)(\/|$)/.exec(fromPath)?.[1] || cookieLang || "en";
    const res = NextResponse.redirect(new URL(`/${lang}/shop/${sc.id}`, req.url), 302);
    res.cookies.set("mtx_country", sc.id, { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }

  await addClick(id);

  const target = new URL(/^https?:\/\//i.test(country.storeUrl) ? country.storeUrl : ext);
  if (!target.searchParams.has("utm_source")) {
    target.searchParams.set("utm_source", "mediatrix");
    target.searchParams.set("utm_medium", "portal");
    target.searchParams.set("utm_campaign", id);
  }
  return NextResponse.redirect(target, 302);
}
