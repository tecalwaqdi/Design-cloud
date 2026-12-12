import type { Metadata } from "next";
import { StoreAdmin } from "@/components/admin/store/StoreAdmin";
import { getCategories, getProducts, getSettings, listOrders } from "@/lib/shop/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "لوحة تحكم المتجر | Mediatrix" };

export default async function StoreAdminPage() {
  const [settings, products, categories, orders] = await Promise.all([getSettings(), getProducts(true), getCategories(true), listOrders()]);
  const safe = { ...settings, payment: { ...settings.payment, secretKey: settings.payment.secretKey ? "••••••••" : "" } };
  return <StoreAdmin settings={safe} products={products} categories={categories} orders={orders} />;
}
