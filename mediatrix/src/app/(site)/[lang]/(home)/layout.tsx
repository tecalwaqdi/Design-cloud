import { t, tr } from "@/lib/i18n";
import { getContent } from "@/lib/store";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Intro } from "@/components/site/Intro";
import { WhatsApp } from "@/components/site/WhatsApp";
import { ChatWidget } from "@/components/site/ChatWidget";
import type { Lang } from "@/lib/types";

/** Chrome of the company site (the online store has its own). */
export default async function HomeLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang;
  const c = await getContent();
  const visible = new Set(c.sections.filter((s) => s.visible).map((s) => s.key));
  const links = [
    visible.has("about") && { href: `/${lang}#about`, label: t("nav_about", lang) },
    visible.has("about") && { href: `/${lang}#story`, label: t("nav_story", lang) },
    visible.has("services") && { href: `/${lang}#services`, label: t("nav_services", lang) },
    visible.has("countries") && { href: `/${lang}#countries`, label: t("nav_network", lang) },
    { href: `/${lang}/shop`, label: t("nav_shop", lang) },
    visible.has("contact") && { href: `/${lang}#contact`, label: t("nav_contact", lang) },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <>
      <Intro name={c.identity.name} />
      <Header lang={lang} name={c.identity.name} logoUrl={c.identity.logoUrl} links={links} />
      <main>{children}</main>
      <Footer c={c} lang={lang} />
      <WhatsApp number={c.contact.whatsapp} label={t("whatsapp", lang)} />
      {c.assistant.enabled ? (
        <ChatWidget
          lang={lang}
          name={tr(c.assistant.name, lang)}
          welcome={tr(c.assistant.welcome, lang)}
          suggestions={c.assistant.faq.map((f) => tr(f.q, lang)).filter(Boolean)}
          whatsapp={c.contact.whatsapp}
          email={c.contact.email}
        />
      ) : null}
    </>
  );
}
