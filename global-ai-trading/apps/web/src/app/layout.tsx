import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = { title: 'Global AI Trading', description: 'منصة شخصية للتداول العالمي متعدد الوسطاء', robots: { index: false, follow: false }, manifest: '/manifest.webmanifest' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#111214' };

export default async function Root({ children }: { children: React.ReactNode }) {
  const c = await cookies(), lang = c.get('gat_lang')?.value === 'en' ? 'en' : 'ar', theme = c.get('gat_theme')?.value, nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-theme={theme === 'dark' || theme === 'light' ? theme : undefined} suppressHydrationWarning>
      <head>{!theme && <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark'" }} />}</head>
      <body><Providers lang={lang}>{children}</Providers></body>
    </html>
  );
}
