import { SaIcon } from "./Icons";
import { sa } from "@/lib/sa";
import type { Lang } from "@/lib/types";

/** Mobile quick actions, always at hand. */
export function BottomBar({ lang }: { lang: Lang }) {
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[0.68rem] font-semibold text-navy-soft transition active:scale-95";
  return (
    <nav className="glass fixed inset-x-3 bottom-3 z-40 flex items-stretch rounded-2xl px-1 md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }} aria-label="quick actions">
      <a href="/store" className={`${item} !text-gold-deep`}>
        <span className="btn-gold flex h-9 w-9 items-center justify-center rounded-full">
          <SaIcon name="bag" className="h-[18px] w-[18px]" />
        </span>
        {sa.bar.store[lang]}
      </a>
      <a href={`/${lang}#business`} className={item}>
        <SaIcon name="doc" className="h-6 w-6 text-gold-deep" stroke={2.4} />
        {sa.bar.quote[lang]}
      </a>
      <a href={`/${lang}#contact`} className={item}>
        <SaIcon name="chat" className="h-6 w-6 text-gold-deep" stroke={2.4} />
        {sa.bar.contact[lang]}
      </a>
      <a href="#top" className={item}>
        <SaIcon name="up" className="h-6 w-6 text-gold-deep" stroke={2.4} />
        {sa.bar.top[lang]}
      </a>
    </nav>
  );
}
