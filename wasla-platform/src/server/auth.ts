import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { AdminRole } from "@prisma/client";
import { db } from "./db";
import { readSession } from "./session";

export const getCustomer = cache(async () => {
  const id = await readSession("customer");
  if (!id) return null;
  const c = await db.customer.findUnique({ where: { id } });
  return c && !c.blocked ? c : null;
});

export const getSupplier = cache(async () => {
  const id = await readSession("supplier");
  if (!id) return null;
  const s = await db.supplier.findUnique({ where: { id }, include: { city: true } });
  return s && s.status !== "INACTIVE" ? s : null;
});

export const getAdmin = cache(async () => {
  const id = await readSession("admin");
  if (!id) return null;
  const a = await db.admin.findUnique({ where: { id } });
  return a && a.active ? a : null;
});

export async function requireCustomer(next = "/my") {
  const c = await getCustomer();
  if (!c) redirect(`/login?next=${encodeURIComponent(next)}`);
  return c;
}

export async function requireSupplier() {
  const s = await getSupplier();
  if (!s) redirect("/supplier/login");
  return s;
}

/** صلاحيات كل دور على أقسام لوحة الإدارة */
export const permissions = {
  dashboard: ["SUPER_ADMIN", "OPERATIONS", "FINANCE", "SUPPORT", "CONTENT", "ANALYST"],
  requests: ["SUPER_ADMIN", "OPERATIONS", "SUPPORT"],
  suppliers: ["SUPER_ADMIN", "OPERATIONS"],
  customers: ["SUPER_ADMIN", "OPERATIONS", "SUPPORT"],
  finance: ["SUPER_ADMIN", "FINANCE"],
  disputes: ["SUPER_ADMIN", "OPERATIONS", "SUPPORT"],
  catalog: ["SUPER_ADMIN", "OPERATIONS", "CONTENT"],
  content: ["SUPER_ADMIN", "CONTENT"],
  messages: ["SUPER_ADMIN", "OPERATIONS"],
  reports: ["SUPER_ADMIN", "FINANCE", "ANALYST", "OPERATIONS"],
  settings: ["SUPER_ADMIN"],
  users: ["SUPER_ADMIN"],
  audit: ["SUPER_ADMIN"],
  revealPhone: ["SUPER_ADMIN", "OPERATIONS", "SUPPORT"],
} satisfies Record<string, AdminRole[]>;

export type Permission = keyof typeof permissions;

export function can(role: AdminRole, p: Permission) {
  return (permissions[p] as AdminRole[]).includes(role);
}

export async function requireAdmin(p: Permission = "dashboard") {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  if (!can(a.role, p)) redirect("/admin?denied=1");
  return a;
}
