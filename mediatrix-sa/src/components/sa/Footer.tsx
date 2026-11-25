import Link from "next/link";
import { Logo } from "../art/Logo";
import { sa } from "@/lib/sa";
import type { Lang } from "@/lib/types";

export function SaFooter({ lang, email }: { lang: Lang; email: string }) {
  const col = "flex flex-col gap-2.5 text-sm text-mist";
  const h = "mb-1 text-xs font-bold uppercase tracking-[0.2em] text-gold-deep rtl:tracking-normal";
  return (
    <footer className="relative border-t border-white/80 bg-gradient-to-b from-transparent to-ice-200/80 pb-28 pt-14 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div className="flex flex-col items-center gap-4 text-center md:items-start md:text-start">
          <Logo animated={false} size="sm" />
          <p className="max-w-xs text-sm leading-relaxed text-mist">{sa.footer.tagline[lang]}</p>
          <a href="https://mediatrixglobal.com" className="inline-flex items-center gap-2 text-xs font-semibold text-gold-deep hover:underline">
            🌐 {sa.footer.global[lang]}
          </a>
        </div>
        <div className={`${col} hidden md:flex`}>
          <p className={h}>{lang === "ar" ? "الموقع" : "Site"}</p>
          {sa.nav.map((n) => (
            <a key={n.id} href={`/${lang}#${n.id}`} className="hover:text-gold-deep">
              {n.t[lang]}
            </a>
          ))}
        </div>
        <div className={`${col} hidden md:flex`}>
          <p className={h}>{sa.products.kicker[lang]}</p>
          {sa.products.items.map((p) => (
            <a key={p.icon} href="/store" className="hover:text-gold-deep">
              {p.t[lang]}
            </a>
          ))}
        </div>
        <div className={`${col} items-center text-center md:items-start md:text-start`}>
          <p className={h}>{sa.contact.kicker[lang]}</p>
          <a href={`mailto:${email}`} className="hover:text-gold-deep" dir="ltr">
            {email}
          </a>
          <span>{sa.contact.hours[lang]}</span>
          <a href="/store" className="font-semibold text-gold-deep hover:underline">
            {sa.storeBtn[lang]} {lang === "ar" ? "←" : "→"}
          </a>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl px-5 md:px-8">
        <div className="gold-hairline" />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-mist md:justify-between">
          <span>
            © {new Date().getFullYear()} {sa.name[lang]}. {sa.footer.rights[lang]}
          </span>
          <Link href={`/${lang}/privacy`} className="hover:text-gold-deep">
            {sa.footer.privacy[lang]}
          </Link>
        </div>
      </div>
    </footer>
  );
}
