import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ArtDefs } from "@/components/illustrations/defs";

export const metadata: Metadata = {
  title: { default: "وصلة | قطع غيار السيارات من أقرب مورد", template: "%s | وصلة" },
  description: "اطلب قطعة غيار سيارتك مرة واحدة، وتصلك عروض الأسعار من موردي قطع الغيار في مدينتك. قارن واختر الأنسب.",
  applicationName: "وصلة",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#122043", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-dvh">
        <ArtDefs />
        {children}
      </body>
    </html>
  );
}
