import type { Metadata } from "next";
import type { Admin } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin, permissions } from "@/server/auth";
import { Card, CardHeader } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { EditRow } from "@/components/admin/edit-row";
import { saveAdminUser, toggleAdminUser } from "../../actions";
import { adminRoleLabel } from "@/lib/status";
import { dateTime } from "@/lib/format";

export const metadata: Metadata = { title: "المستخدمون — الإدارة" };

const permLabel: Record<string, string> = {
  dashboard: "النظرة العامة", requests: "الطلبات", suppliers: "الموردون", customers: "العملاء", finance: "المالية", disputes: "النزاعات", catalog: "الكتالوج",
  content: "المحتوى", messages: "الرسائل", reports: "التقارير", settings: "الإعدادات", users: "المستخدمون", audit: "سجل التدقيق", revealPhone: "كشف أرقام العملاء",
};

function UserForm({ u }: { u?: Admin }) {
  return (
    <ActionForm action={saveAdminUser} resetOnSuccess={!u}>
      {u && <input type="hidden" name="id" value={u.id} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="الاسم" required><Input name="name" defaultValue={u?.name} required /></Field>
        <Field label="البريد" required><Input name="email" type="email" dir="ltr" defaultValue={u?.email} required /></Field>
        <Field label="الدور" required>
          <Select name="role" defaultValue={u?.role ?? "SUPPORT"}>
            {Object.entries(adminRoleLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label={u ? "كلمة مرور جديدة" : "كلمة المرور"} hint={u ? "اتركها فارغة للإبقاء" : "10 أحرف على الأقل"}><Input name="password" type="password" dir="ltr" autoComplete="new-password" required={!u} /></Field>
      </div>
      <SubmitButton size="sm" variant="dark">{u ? "حفظ" : "إضافة مستخدم"}</SubmitButton>
    </ActionForm>
  );
}

export default async function AdminUsers() {
  const me = await requireAdmin("users");
  const users = await db.admin.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageTitle title="المستخدمون والصلاحيات" />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="space-y-3">
          <EditRow isNew summary={<span className="font-bold text-gold-700">إضافة مستخدم</span>}><UserForm /></EditRow>
          {users.map((u) => (
            <EditRow key={u.id} summary={
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-navy-900 font-bold text-white">{u.name.slice(0, 1)}</span>
                <div className="flex-1"><p className="font-bold">{u.name} {u.id === me.id && <span className="text-xs text-navy-400">(أنت)</span>}</p><p className="text-xs text-navy-400" dir="ltr">{u.email}</p></div>
                <Badge tone="navy">{adminRoleLabel[u.role]}</Badge>
                {!u.active && <Badge tone="red">موقوف</Badge>}
                <span className="hidden text-xs text-navy-400 md:block">آخر دخول {dateTime(u.lastLoginAt)}</span>
              </div>
            }>
              <UserForm u={u} />
              {u.id !== me.id && <div className="mt-3 border-t border-navy-50 pt-3"><ActionButton variant={u.active ? "danger" : "success"} run={toggleAdminUser.bind(null, u.id)} confirm={u.active ? "إيقاف هذا الحساب؟" : "تفعيل هذا الحساب؟"}>{u.active ? "إيقاف الحساب" : "تفعيل الحساب"}</ActionButton></div>}
            </EditRow>
          ))}
        </div>
        <Card className="h-fit">
          <CardHeader title="مصفوفة الصلاحيات" />
          <div className="overflow-x-auto p-3">
            <table className="w-full text-xs">
              <thead><tr><th className="p-2 text-right" />{Object.keys(adminRoleLabel).map((r) => <th key={r} className="p-1 font-semibold text-navy-500 [writing-mode:vertical-rl]">{adminRoleLabel[r]}</th>)}</tr></thead>
              <tbody className="divide-y divide-navy-50">
                {Object.entries(permissions).map(([p, roles]) => (
                  <tr key={p}><td className="p-2 font-semibold">{permLabel[p] ?? p}</td>{Object.keys(adminRoleLabel).map((r) => <td key={r} className="p-1 text-center">{(roles as string[]).includes(r) ? <span className="inline-block size-2.5 rounded-full bg-emerald-500" aria-label="مسموح" /> : <span className="inline-block size-2.5 rounded-full bg-navy-100" aria-label="غير مسموح" />}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
