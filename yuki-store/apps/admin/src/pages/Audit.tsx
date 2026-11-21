import { Fragment, useState } from "react";
import { api, fmtDate } from "../api";
import { Empty, ErrorBox, PageHeader, useLoad } from "../components/ui";

const LABELS: Record<string, string> = {
  "staff.login": "تسجيل دخول", "staff.2fa_enabled": "تفعيل المصادقة الثنائية", "staff.create": "إضافة موظف", "staff.update": "تعديل موظف", "staff.password_changed": "تغيير كلمة المرور",
  "role.create": "إنشاء دور", "role.update": "تعديل دور", "role.delete": "حذف دور",
  "product.create": "إضافة منتج", "product.update": "تعديل منتج", "product.trash": "حذف منتج", "product.restore": "استرجاع منتج", "product.purge": "حذف نهائي", "product.duplicate": "نسخ منتج", "product.bulk_update": "تعديل جماعي",
  "category.create": "إضافة قسم", "category.update": "تعديل قسم", "category.delete": "حذف قسم",
  "customer.update": "تعديل عميل", "customer.view_pii": "عرض بيانات عميل", "settings.theme": "تعديل الهوية", "settings.otp": "إعدادات التحقق",
};

export function AuditPage() {
  const [type, setType] = useState("");
  const [before, setBefore] = useState<number | null>(null);
  const { data, error } = useLoad(() => api(`/audit?${new URLSearchParams({ ...(type ? { entityType: type } : {}), ...(before ? { before: String(before) } : {}) })}`), [type, before]);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <PageHeader title="سجل الأنشطة" subtitle="كل إجراء إداري مسجّل مع القيم قبل التعديل وبعده، ولا يمكن تعديل السجل" />
      <ErrorBox error={error} />
      <div className="card mb-4 flex gap-3">
        <select className="input w-auto" value={type} onChange={(e) => (setType(e.target.value), setBefore(null))}>
          <option value="">كل الأنواع</option>
          <option value="product">المنتجات</option><option value="category">الأقسام</option><option value="staff">الموظفون</option><option value="role">الأدوار</option><option value="customer">العملاء</option><option value="settings">الإعدادات</option>
        </select>
      </div>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text="لا توجد أنشطة" /> : (
          <table className="w-full">
            <thead><tr><th className="th">الوقت</th><th className="th">الموظف</th><th className="th">الإجراء</th><th className="th">العنصر</th><th className="th">IP</th><th className="th"></th></tr></thead>
            <tbody>
              {data?.items.map((r: any) => (
                <Fragment key={r.id}>
                  <tr>
                    <td className="td whitespace-nowrap text-xs">{fmtDate(r.createdAt)}</td>
                    <td className="td">{r.actorName ?? "النظام"}</td>
                    <td className="td">{LABELS[r.action] ?? r.action}</td>
                    <td className="td text-xs text-slate-500" dir="ltr">{r.entityType}{r.entityId ? `:${r.entityId.slice(0, 8)}` : ""}</td>
                    <td className="td text-xs text-slate-500" dir="ltr">{r.ip}</td>
                    <td className="td">{(r.before || r.after) && <button className="text-xs text-brand-600" onClick={() => setOpen(open === r.id ? null : r.id)}>التفاصيل</button>}</td>
                  </tr>
                  {open === r.id && (
                    <tr><td colSpan={6} className="bg-slate-50 p-4">
                      <div className="grid gap-4 md:grid-cols-2" dir="ltr">
                        <div><div className="mb-1 text-xs font-semibold">Before</div><pre className="overflow-x-auto rounded bg-white p-2 text-xs">{JSON.stringify(r.before, null, 2)}</pre></div>
                        <div><div className="mb-1 text-xs font-semibold">After</div><pre className="overflow-x-auto rounded bg-white p-2 text-xs">{JSON.stringify(r.after, null, 2)}</pre></div>
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data?.nextBefore && <div className="mt-4 text-center"><button className="btn-ghost" onClick={() => setBefore(data.nextBefore)}>الأقدم ←</button></div>}
    </>
  );
}
