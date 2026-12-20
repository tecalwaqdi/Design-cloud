import { SetStaffPasswordModal } from "../components/ChangePassword";
import { useState, type FormEvent } from "react";
import { api, fmtDate } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field, Modal, PageHeader, useLoad } from "../components/ui";

export function StaffPage() {
  const sec = useLoad<{ require2fa: boolean }>(() => api("/auth/security"));
  const { me } = useAuth();
  const staff = useLoad(() => api("/staff"));
  const roles = useLoad(() => api("/roles"));
  const perms = useLoad(() => api<Record<string, string>>("/auth/permissions"));
  const [err, setErr] = useState<string | null>(null);
  const [newStaff, setNewStaff] = useState<{ name: string; email: string; roleId: string } | null>(null);
  const [created, setCreated] = useState<{ email: string; tempPassword: string } | null>(null);
  const [pwFor, setPwFor] = useState<any>(null);
  const [role, setRole] = useState<{ id?: string; name: string; permissions: string[] } | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      staff.reload();
      roles.reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const roleName = (id: string) => roles.data?.find((r: any) => r.id === id)?.name ?? "—";

  const saveStaff = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      const r = await api("/staff", { body: newStaff });
      setCreated({ email: newStaff!.email, tempPassword: r.tempPassword });
      setNewStaff(null);
    });
  };
  const saveRole = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (role!.id) await api(`/roles/${role!.id}`, { method: "PATCH", body: { name: role!.name, permissions: role!.permissions } });
      else await api("/roles", { body: { name: role!.name, permissions: role!.permissions } });
      setRole(null);
    });
  };

  return (
    <>
      <PageHeader title="الموظفون والصلاحيات" subtitle={sec.data?.require2fa ? "التحقق بخطوتين مطلوب لكل حساب" : "الدخول بكلمة المرور فقط"} />
      {sec.data && (
        <div className="card mb-4 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-semibold">التحقق بخطوتين (رمز من تطبيق المصادقة)</div>
            <p className="mt-1 text-xs text-slate-500">{sec.data.require2fa ? "مفعّل: كل موظف يدخل بكلمة المرور ثم رمز من 6 أرقام. أقوى حماية للوحة." : "موقوف: الدخول بالبريد وكلمة المرور فقط. استخدم كلمة مرور قوية ولا تشاركها."}</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={sec.data.require2fa} onChange={async (e) => {
              const on = e.target.checked;
              if (!on && !confirm("إيقاف التحقق بخطوتين لكل الحسابات؟ سيكفي البريد وكلمة المرور للدخول.")) return;
              await api("/auth/security", { method: "PUT", body: { require2fa: on } });
              sec.reload();
            }} />
            {sec.data.require2fa ? "مفعّل" : "موقوف"}
          </label>
        </div>
      )}
      <ErrorBox error={err ?? staff.error ?? roles.error} />

      <div className="card mb-6 overflow-x-auto p-0">
        <div className="flex items-center justify-between p-4"><h2 className="font-semibold">الموظفون</h2><button className="btn-primary" onClick={() => setNewStaff({ name: "", email: "", roleId: roles.data?.find((r: any) => !r.isOwner)?.id ?? "" })}>+ موظف</button></div>
        <table className="w-full">
          <thead><tr><th className="th">الاسم</th><th className="th">البريد</th><th className="th">الدور</th><th className="th">2FA</th><th className="th">آخر دخول</th><th className="th">الحالة</th><th className="th"></th></tr></thead>
          <tbody>
            {staff.data?.map((s: any) => (
              <tr key={s.id}>
                <td className="td font-medium">{s.name}</td>
                <td className="td text-xs" dir="ltr">{s.email}</td>
                <td className="td">
                  {s.id === me?.id ? roleName(s.roleId) : (
                    <select className="input w-auto py-1" value={s.roleId} onChange={(e) => run(() => api(`/staff/${s.id}`, { method: "PATCH", body: { roleId: e.target.value } }))}>
                      {roles.data?.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  )}
                </td>
                <td className="td">{s.totpEnabled ? "✅" : "⏳"}</td>
                <td className="td text-xs">{fmtDate(s.lastLoginAt)}</td>
                <td className="td">{s.isActive ? <span className="badge bg-green-100 text-green-700">نشط</span> : <span className="badge bg-slate-100 text-slate-500">معطّل</span>}</td>
                <td className="td whitespace-nowrap text-xs">
                  {s.id !== me?.id && <>
                    <button className="text-brand-600" onClick={() => run(() => api(`/staff/${s.id}`, { method: "PATCH", body: { isActive: !s.isActive } }))}>{s.isActive ? "تعطيل" : "تفعيل"}</button>{" · "}
                    <button className="text-brand-600" onClick={() => confirm("إعادة ضبط المصادقة الثنائية لهذا الموظف؟") && run(() => api(`/staff/${s.id}`, { method: "PATCH", body: { reset2fa: true } }))}>إعادة ضبط 2FA</button>{" · "}
                    <button className="text-brand-600" onClick={() => setPwFor(s)}>كلمة مرور جديدة</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto p-0">
        <div className="flex items-center justify-between p-4"><h2 className="font-semibold">الأدوار</h2><button className="btn-primary" onClick={() => setRole({ name: "", permissions: [] })}>+ دور</button></div>
        <table className="w-full">
          <thead><tr><th className="th">الدور</th><th className="th">الصلاحيات</th><th className="th">الموظفون</th><th className="th"></th></tr></thead>
          <tbody>
            {roles.data?.map((r: any) => (
              <tr key={r.id}>
                <td className="td font-medium">{r.name}</td>
                <td className="td text-xs text-slate-600">{r.isOwner ? "كل الصلاحيات" : `${r.permissions.length} صلاحية`}</td>
                <td className="td">{r.members}</td>
                <td className="td whitespace-nowrap text-xs">{!r.isOwner && <>
                  <button className="text-brand-600" onClick={() => setRole({ id: r.id, name: r.name, permissions: r.permissions })}>تعديل</button>{" · "}
                  <button className="text-red-600" onClick={() => confirm(`حذف الدور "${r.name}"؟`) && run(() => api(`/roles/${r.id}`, { method: "DELETE" }))}>حذف</button>
                </>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SetStaffPasswordModal staff={pwFor} onClose={() => setPwFor(null)} />
      <Modal open={!!newStaff} onClose={() => setNewStaff(null)} title="إضافة موظف">
        {newStaff && (
          <form className="space-y-4" onSubmit={saveStaff}>
            <Field label="الاسم"><input className="input" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} required /></Field>
            <Field label="البريد"><input className="input" type="email" dir="ltr" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} required /></Field>
            <Field label="الدور">
              <select className="input" value={newStaff.roleId} onChange={(e) => setNewStaff({ ...newStaff, roleId: e.target.value })} required>
                <option value="">اختر</option>
                {roles.data?.filter((r: any) => !r.isOwner || me?.isOwner).map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <div className="flex justify-end"><button className="btn-primary">إضافة</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!created} onClose={() => setCreated(null)} title="تم إنشاء الحساب">
        {created && (
          <div className="space-y-3 text-sm">
            <p>سلّم الموظف بيانات الدخول التالية بطريقة آمنة. <b>كلمة المرور المؤقتة تظهر مرة واحدة فقط.</b> سيُطلب منه تفعيل المصادقة الثنائية عند أول دخول.</p>
            <div className="rounded-lg bg-slate-100 p-3" dir="ltr"><div>{created.email}</div><code className="select-all font-bold">{created.tempPassword}</code></div>
          </div>
        )}
      </Modal>
      <Modal open={!!role} onClose={() => setRole(null)} title={role?.id ? "تعديل دور" : "دور جديد"}>
        {role && perms.data && (
          <form className="space-y-4" onSubmit={saveRole}>
            <Field label="اسم الدور"><input className="input" value={role.name} onChange={(e) => setRole({ ...role, name: e.target.value })} required /></Field>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(perms.data).map(([k, label]) => (
                <label key={k} className="flex items-start gap-2 rounded-lg border border-slate-200 p-2 text-sm">
                  <input type="checkbox" className="mt-1" checked={role.permissions.includes(k)} onChange={(e) => setRole({ ...role, permissions: e.target.checked ? [...role.permissions, k] : role.permissions.filter((p) => p !== k) })} />
                  <span>{label}<span className="block text-xs text-slate-400" dir="ltr">{k}</span></span>
                </label>
              ))}
            </div>
            <div className="flex justify-end"><button className="btn-primary">حفظ</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
