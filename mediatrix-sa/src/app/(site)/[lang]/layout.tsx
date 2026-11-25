import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../../globals.css";
import { fontVars } from "@/lib/fonts";
import { dirOf, isLang } from "@/lib/i18n";
import { getContent } from "@/lib/store";
import { sa } from "@/lib/sa";
import { Gate } from "@/components/sa/Gate";
import { SaHeader } from "@/components/sa/Header";
import { SaFooter } from "@/components/sa/Footer";
import { BottomBar } from "@/components/sa/BottomBar";
import { VisitTracker } from "@/components/site/VisitTracker";
import type { Lang } from "@/lib/types";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#eef4f5" };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const base = process.env.SITE_URL || "https://mediatrix.sa";
  const title = sa.seoTitle[lang];
  const description = sa.seoDesc[lang];
  return {
    metadataBase: new URL(base),
    title,
    description,
    applicationName: sa.name[lang],
    alternates: { canonical: `/${lang}`, languages: { ar: "/ar", en: "/en", "x-default": "/ar" } },
    openGraph: {
      title,
      description,
      url: `/${lang}`,
      siteName: sa.name[lang],
      locale: lang === "ar" ? "ar_SA" : "en_US",
      alternateLocale: lang === "ar" ? ["en_US"] : ["ar_SA"],
      images: [{ url: `/og-${lang}.png`, width: 1200, height: 630, alt: title }],
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description, images: [`/og-${lang}.png`] },
    robots: { index: true, follow: true },
    icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
    formatDetection: { telephone: false },
  };
}

function jsonLd(lang: Lang) {
  const base = (process.env.SITE_URL || "https://mediatrix.sa").replace(/\/$/, "");
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: sa.name.en,
    alternateName: sa.name.ar,
    url: `${base}/${lang}`,
    logo: `${base}/logo.png`,
    description: sa.seoDesc[lang],
    areaServed: { "@type": "Country", name: "Saudi Arabia" },
    parentOrganization: { "@type": "Organization", name: "Mediatrix", url: "https://mediatrixglobal.com" },
  }).replace(/</g, "\\u003c");
}

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const c = await getContent();
  const email = c.contact.email || sa.contact.email;

  return (
    <html suppressHydrationWarning lang={lang} dir={dirOf(lang)} className={fontVars} style={{ ["--gold" as string]: c.identity.gold, ["--navy" as string]: c.identity.navy }}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(lang) }} />
      </head>
      <body className="bg-ice min-h-screen">
        <Gate lang={lang} />
        <SaHeader lang={lang} />
        <main>{children}</main>
        <SaFooter lang={lang} email={email} />
        <BottomBar lang={lang} />
        <VisitTracker />
      </body>
    </html>
  );
}
