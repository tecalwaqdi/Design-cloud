import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StoreAdmin } from "@/components/admin/store/StoreAdmin";
import { settingsFor } from "@/lib/shop/admin-view";
import { getMe, listUsers } from "@/lib/auth";
import { allCountries, has, inCountry } from "@/lib/perms";
import { getCategories, getProducts, getSettings, listOrders } from "@/lib/shop/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "لوحة تحكم المتجر | Mediatrix" };

export default async function StoreAdminPage() {
  const me = await getMe();
  if (!me) redirect("/admin/login");
  const [settings, products, categories, orders] = await Promise.all([getSettings(), getProducts(true), getCategories(true), has(me, "orders.view") ? listOrders() : Promise.resolve([])]);
  const users = has(me, "users.manage") && (me.owner || allCountries(me)) ? (await listUsers()).map(({ passwordHash: _h, ...u }) => (void _h, u)) : null;
  return (
    <StoreAdmin
      me={me}
      users={users}
      settings={settingsFor(settings, me)}
      products={products}
      categories={categories}
      orders={orders.filter((o) => inCountry(me, o.country))}
    />
  );
}
