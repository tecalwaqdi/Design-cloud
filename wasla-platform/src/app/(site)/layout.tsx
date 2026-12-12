import { db } from "@/server/db";
import { getCustomer } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { CartProvider } from "@/components/site/cart";
import { CartToast } from "@/components/site/cart-toast";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [categories, customer, settings] = await Promise.all([
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, illustration: true } }),
    getCustomer(),
    getSettings(),
  ]);
  return (
    <CartProvider>
      <SiteHeader categories={categories} signedIn={Boolean(customer)} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter categories={categories} phone={settings.supportPhone} email={settings.supportEmail} />
      <CartToast />
    </CartProvider>
  );
}
