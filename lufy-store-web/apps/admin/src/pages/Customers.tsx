import { useState } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { useAuth } from "../auth";
import { Empty, ErrorBox, Field, Modal, PageHeader, useLoad } from "../components/ui";

type Group = { id: string; name: string; color: string; discountPercent: number; note: string; members: number; orders: number; revenue: number; discountGiven: number };
const EMPTY_G = { id: "", name: "", color: "#C9A04A", discountPercent: 0, note: "" };

function GroupChip({ g }: { g?: Pick<Group, "name" | "color"> | null }) {
  if (!g) return null;
  return <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs" style={{ borderColor: g.color, color: g.color }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: g.color }} />{g.name}</span>;
}

function GroupsPanel({ groups, reload, onFilter }: { groups: Group[] | undefined; reload: () => void; onFilter: (id: string) => void }) {
  const { can } = useAuth();
  const [edit, setEdit] = useState<typeof EMPTY_G | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    if (!edit) return;
    setErr(null);
    try {
      const body = { name: edit.name, color: edit.color, discountPercent: Number(edit.discountPercent) || 0, note: edit.note };
      if (edit.id) await api(`/customer-groups/${edit.id}`, { method: "PUT", body });
      else await api("/customer-groups", { body });
      setEdit(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const remove = async (g: Group) => {
    if (!confirm(`حذف مجموعة «${g.name}»؟ يبقى أعضاؤها عملاء عاديين.`)) return;
    await api(`/customer-groups/${g.id}`, { method: "DELETE" });
    reload();
  };
  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="font-semibold">مجموعات العملاء</div>
        {can("customers.edit") && <button className="btn-ghost" onClick={() => setEdit({ ...EMPTY_G })}>+ مجموعة جديدة</button>}
      </div>
      {!groups ? <div className="h-20 animate-pulse rounded-xl bg-slate-100" /> : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
          أنشئ مجموعات مثل <b>VIP</b> أو <b>جملة</b> أو <b>مؤثرين</b>، وأعطِ كل مجموعة خصمًا تلقائيًا يظهر لأعضائها في السلة، أو عروضًا خاصة بها من صفحة العروض.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-slate-200 bg-white p-4" style={{ borderTopColor: g.color, borderTopWidth: 3 }}>
              <div className="flex items-center justify-between">
                <b>{g.name}</b>
                {g.discountPercent > 0 && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">خصم {g.discountPercent}%</span>}
              </div>
              <div className="mt-2 grid grid-cols-3 text-center text-xs text-slate-500">
                <div><b className="block text-base text-slate-900">{g.members}</b>عضو</div>
                <div><b className="block text-base text-slate-900">{g.orders}</b>طلب</div>
                <div><b className="block text-sm text-slate-900">{fmtSar(g.revenue)}</b>مبيعات</div>
              </div>
              <div className="mt-3 flex gap-3 text-xs">
                <button className="text-brand-600" onClick={() => onFilter(g.id)}>عرض الأعضاء</button>
                {can("customers.edit") && <button className="text-slate-600" onClick={() => setEdit({ id: g.id, name: g.name, color: g.color, discountPercent: g.discountPercent, note: g.note })}>تعديل</button>}
                {can("customers.edit") && <button className="text-red-600" onClick={() => remove(g)}>حذف</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "تعديل مجموعة" : "مجموعة جديدة"}>
        {edit && (
          <div className="space-y-3">
            <Field label="اسم المجموعة"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="مثل: VIP" /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="خصم تلقائي لأعضائها %" hint="0 = بدون خصم. يُجمع مع العروض والكوبونات"><input className="input" type="number" min="0" max="90" value={edit.discountPercent} onChange={(e) => setEdit({ ...edit, discountPercent: Number(e.target.value) })} /></Field>
              <Field label="اللون"><input type="color" className="h-10 w-16 rounded border" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} /></Field>
            </div>
            <Field label="ملاحظة داخلية"><input className="input" value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
            <ErrorBox error={err} />
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setEdit(null)}>إلغاء</button>
              <button className="btn-primary" disabled={edit.name.trim().length < 2} onClick={save}>حفظ</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function CustomersPage() {
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string[]>([]);
  const { data, error, reload } = useLoad(() => api(`/customers?${new URLSearchParams({ q, page: String(page), group })}`), [q, page, group]);
  const groups = useLoad<Group[]>(() => api("/customer-groups"));
  const [open, setOpen] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const gById = (id: string | null) => groups.data?.find((g) => g.id === id) ?? null;

  const view = async (id: string) => {
    const c = await api(`/customers/${id}`);
    setOpen(c);
    setNotes(c.notes ?? "");
  };
  const patch = async (body: object, close = true) => {
    setErr(null);
    try {
      await api(`/customers/${open.id}`, { method: "PATCH", body });
      if (close) setOpen(null);
      else setOpen({ ...open, ...body });
      reload();
      groups.reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const bulkGroup = async (groupId: string | null) => {
    await api("/customers/bulk-group", { body: { ids: sel, groupId } });
    setSel([]);
    reload();
    groups.reload();
  };

  return (
    <>
      <PageHeader title="العملاء" subtitle={data ? `${data.total} عميل` : ""} />
      <ErrorBox error={error} />
      <GroupsPanel groups={groups.data ?? undefined} reload={groups.reload} onFilter={(id) => { setGroup(id); setPage(1); }} />
      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <input className="input max-w-sm" placeholder={can("customers.pii") ? "بحث بالاسم أو الجوال" : "بحث بالاسم"} value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
        <select className="input w-auto" value={group} onChange={(e) => (setGroup(e.target.value), setPage(1))}>
          <option value="">كل العملاء</option>
          <option value="none">بدون مجموعة</option>
          {groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        {sel.length > 0 && can("customers.edit") && (
          <div className="flex items-center gap-2 border-s ps-3">
            <span className="text-sm text-slate-600">{sel.length} محدد:</span>
            <select className="input w-auto" value="" onChange={(e) => e.target.value && bulkGroup(e.target.value === "__none" ? null : e.target.value)}>
              <option value="">نقل إلى مجموعة…</option>
              {groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              <option value="__none">إزالة من المجموعة</option>
            </select>
          </div>
        )}
      </div>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text={group ? "لا يوجد عملاء في هذه المجموعة" : "لا يوجد عملاء بعد. يُنشأ حساب العميل عند أول تسجيل دخول برقم الجوال"} /> : (
          <table className="w-full">
            <thead><tr>
              <th className="th w-8"><input type="checkbox" checked={!!data && sel.length === data.items.length && sel.length > 0} onChange={(e) => setSel(e.target.checked ? data.items.map((c: any) => c.id) : [])} /></th>
              <th className="th">العميل</th><th className="th">الجوال</th><th className="th">المجموعة</th><th className="th">النقاط</th><th className="th">آخر دخول</th><th className="th">التسجيل</th><th className="th"></th>
            </tr></thead>
            <tbody>
              {data?.items.map((c: any) => (
                <tr key={c.id}>
                  <td className="td"><input type="checkbox" checked={sel.includes(c.id)} onChange={(e) => setSel(e.target.checked ? [...sel, c.id] : sel.filter((x) => x !== c.id))} /></td>
                  <td className="td font-medium">{c.name || "—"} {c.isBlocked && <span className="badge bg-red-100 text-red-700">موقوف</span>}</td>
                  <td className="td" dir="ltr">{c.phone}</td>
                  <td className="td"><GroupChip g={gById(c.groupId)} /></td>
                  <td className="td">{c.points || "—"}</td>
                  <td className="td text-xs">{fmtDate(c.lastLoginAt)}</td>
                  <td className="td text-xs">{fmtDate(c.createdAt)}</td>
                  <td className="td"><button className="text-xs text-brand-600" onClick={() => view(c.id)}>عرض</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && data.total > data.perPage && (
        <div className="mt-4 flex justify-center gap-2">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
          <button className="btn-ghost" disabled={page * data.perPage >= data.total} onClick={() => setPage(page + 1)}>التالي</button>
        </div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name || "عميل"}>
        {open && (
          <div className="space-y-4 text-sm">
            <ErrorBox error={err} />
            <dl className="grid grid-cols-2 gap-3">
              <dt className="text-slate-500">الجوال</dt><dd dir="ltr" className="text-end">{open.phone}</dd>
              <dt className="text-slate-500">البريد</dt><dd>{open.email || "—"}</dd>
              <dt className="text-slate-500">رمز الإحالة</dt><dd>{open.referralCode}</dd>
              <dt className="text-slate-500">النقاط</dt><dd>{open.points}</dd>
              <dt className="text-slate-500">موافقات التسويق</dt><dd>{[open.marketingWhatsapp && "واتساب", open.marketingSms && "SMS", open.marketingEmail && "بريد"].filter(Boolean).join("، ") || "لا يوجد"}</dd>
            </dl>
            {can("customers.edit") && (
              <>
                <label className="block"><span className="label">المجموعة</span>
                  <select className="input" value={open.groupId ?? ""} onChange={(e) => patch({ groupId: e.target.value || null }, false)}>
                    <option value="">بدون مجموعة</option>
                    {groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}{g.discountPercent ? ` (خصم ${g.discountPercent}%)` : ""}</option>)}
                  </select>
                </label>
                <label className="block"><span className="label">ملاحظات داخلية</span><textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
                <div className="flex justify-between">
                  <button className={open.isBlocked ? "btn-ghost" : "btn-danger"} onClick={() => patch({ isBlocked: !open.isBlocked })}>{open.isBlocked ? "رفع الإيقاف" : "إيقاف الحساب"}</button>
                  <button className="btn-primary" onClick={() => patch({ notes })}>حفظ الملاحظات</button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
