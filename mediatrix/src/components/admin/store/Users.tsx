"use client";
import { useState } from "react";
import { Btn, Card, Field, Text, Toggle, inputCls } from "../ui";
import { Empty, Flag, fmtDate } from "./common";
import { PERMS, PRESETS, type MeView, type Perm } from "@/lib/perms";
import type { ShopCountry } from "@/lib/shop/types";

export type UserView = { id: string; username: string; name: string; countries: string[]; perms: Perm[]; enabled: boolean; createdAt: string; lastLogin: string };
type Draft = Omit<UserView, "createdAt" | "lastLogin" | "id"> & { id?: string; password: string };

const GLOBAL_ONLY: Perm[] = ["site.manage", "messages.view", "backups.manage", "users.manage", "payments.manage", "policies.manage", "appearance.manage", "categories.manage", "products.manage"];
const groups = [...new Set(PERMS.map((p) => p.group))];

function genPassword() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => a[b % a.length]).join("");
}

export function UsersTab({ me, users, setUsers, countries, notify }: { me: MeView; users: UserView[]; setUsers: (u: UserView[]) => void; countries: ShopCountry[]; notify: (ok: boolean, m: string) => void }) {
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const cname = (id: string) => (id === "*" ? "كل الدول" : (countries.find((c) => c.id === id)?.name.ar ?? id));

  async function save() {
    if (!edit) return;
    setBusy(true);
    const r = await fetch("/api/admin/users", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(edit) }).catch(() => null);
    setBusy(false);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) return notify(false, j?.error || "تعذّر الحفظ");
    setUsers(users.some((u) => u.id === j.id) ? users.map((u) => (u.id === j.id ? j : u)) : [...users, j]);
    setEdit(null);
    notify(true, edit.id ? "تم تحديث المستخدم ✓ (يُطلب منه الدخول من جديد إذا تغيّرت صلاحياته)" : "تم إنشاء المستخدم ✓");
  }
  async function remove(u: UserView) {
    if (!confirm(`حذف المستخدم «${u.name}»؟ يُسجَّل خروجه فوراً.`)) return;
    const r = await fetch(`/api/admin/users?id=${u.id}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return notify(false, "تعذّر الحذف");
    setUsers(users.filter((x) => x.id !== u.id));
    notify(true, "تم حذف المستخدم");
  }

  const scopedAll = edit?.countries.includes("*");
  const togglePerm = (p: Perm) => edit && setEdit({ ...edit, perms: edit.perms.includes(p) ? edit.perms.filter((x) => x !== p) : [...edit.perms, p] });

  return (
    <>
      <Card
        title="المستخدمون والصلاحيات"
        desc="أنت (المالك) تملك كل الصلاحيات. أضف موظفين أو مدراء دول، وحدد لكل واحد الدول اللي يشوفها وش يقدر يسوي فيها."
        actions={
          <Btn variant="gold" onClick={() => setEdit({ username: "", name: "", password: genPassword(), countries: [countries[0]?.id ?? "sa"], perms: PRESETS[0].perms, enabled: true })}>
            + مستخدم جديد
          </Btn>
        }
      >
        <div className="rounded-xl bg-gold-pale/40 p-3 text-xs leading-6 text-gold-deep">
          الموظف يدخل من <span dir="ltr" className="font-sans">mediatrixglobal.com/admin/login</span> باسم المستخدم وكلمة المرور. أنت تدخل بكلمة المرور فقط وتترك اسم المستخدم فاضي.
        </div>
        {users.length === 0 ? (
          <Empty text="لا يوجد مستخدمون بعد. أنت المالك الوحيد حالياً." />
        ) : (
          <div className="grid gap-3">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-ice-200 bg-white p-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-pale font-bold text-gold-deep">{u.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy">
                    {u.name} <span className="font-sans text-xs font-normal text-mist">@{u.username}</span>
                    {!u.enabled && <span className="ms-2 text-xs text-rose-600">● موقوف</span>}
                  </p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-mist">
                    {u.countries.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1 rounded-full bg-ice-100 px-2 py-0.5">
                        {c !== "*" && <Flag code={countries.find((x) => x.id === c)?.flag ?? ""} className="h-2.5 w-3.5" />}
                        {cname(c)}
                      </span>
                    ))}
                    · {u.perms.length} صلاحية · آخر دخول: {u.lastLogin ? fmtDate(u.lastLogin) : "لم يدخل بعد"}
                  </p>
                </div>
                <Btn onClick={() => setEdit({ ...u, password: "" })}>تعديل</Btn>
                <Btn variant="danger" onClick={() => remove(u)}>
                  حذف
                </Btn>
              </div>
            ))}
          </div>
        )}
      </Card>

      {edit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/20 backdrop-blur-sm" onClick={() => setEdit(null)}>
          <div className="mx-auto my-6 max-w-3xl space-y-5 rounded-3xl bg-ice-50 p-5 shadow-2xl md:p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-navy">{edit.id ? `تعديل ${edit.name}` : "مستخدم جديد"}</h2>
              <div className="flex gap-2">
                <Btn onClick={() => setEdit(null)}>إلغاء</Btn>
                <Btn variant="gold" onClick={save} disabled={busy}>
                  {busy ? "جارٍ الحفظ…" : "حفظ"}
                </Btn>
              </div>
            </div>
            <Card title="الحساب">
              <Toggle checked={edit.enabled} onChange={(enabled) => setEdit({ ...edit, enabled })} label={edit.enabled ? "الحساب مفعّل" : "الحساب موقوف (ما يقدر يدخل)"} />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="الاسم">
                  <Text value={edit.name} onChange={(name) => setEdit({ ...edit, name })} />
                </Field>
                <Field label="اسم المستخدم" hint="إنجليزي بدون مسافات، مثال: london.manager">
                  <Text ltr value={edit.username} onChange={(username) => setEdit({ ...edit, username: username.toLowerCase().replace(/\s/g, "") })} />
                </Field>
              </div>
              <Field label={edit.id ? "كلمة مرور جديدة (اتركها فاضية بدون تغيير)" : "كلمة المرور"} hint="٨ أحرف على الأقل. انسخها وأرسلها للموظف بطريقة آمنة؛ ما تظهر مرة ثانية.">
                <div className="flex gap-2">
                  <Text ltr value={edit.password} onChange={(password) => setEdit({ ...edit, password })} />
                  <Btn onClick={() => setEdit({ ...edit, password: genPassword() })}>توليد</Btn>
                  {edit.password && <Btn onClick={() => navigator.clipboard?.writeText(edit.password).then(() => notify(true, "تم النسخ"))}>نسخ</Btn>}
                </div>
              </Field>
            </Card>

            <Card title="الدول" desc="المستخدم يشوف ويعدّل طلبات ومخزون وإعدادات هذي الدول فقط.">
              <div className="flex flex-wrap gap-2">
                {me.countries.includes("*") && (
                  <button type="button" onClick={() => setEdit({ ...edit, countries: scopedAll ? [countries[0]?.id ?? "sa"] : ["*"] })} className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${scopedAll ? "bg-gold text-white ring-gold" : "bg-white text-navy-soft ring-ice-300"}`}>
                    🌐 كل الدول (أدمن عام)
                  </button>
                )}
                {!scopedAll &&
                  countries.map((c) => {
                    const on = edit.countries.includes(c.id);
                    return (
                      <button key={c.id} type="button" onClick={() => setEdit({ ...edit, countries: on ? edit.countries.filter((x) => x !== c.id) : [...edit.countries, c.id] })} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${on ? "bg-gold text-white ring-gold" : "bg-white text-navy-soft ring-ice-300"}`}>
                        <Flag code={c.flag} className="h-3 w-4" />
                        {c.name.ar}
                      </button>
                    );
                  })}
              </div>
            </Card>

            <Card title="الصلاحيات">
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-mist">قوالب جاهزة:</span>
                {PRESETS.map((p) => (
                  <button key={p.k} type="button" title={p.desc} onClick={() => setEdit({ ...edit, perms: p.perms.filter((x) => me.perms.includes(x)) })} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gold-deep ring-1 ring-gold/40 hover:bg-gold-pale">
                    {p.label}
                  </button>
                ))}
                {scopedAll && (
                  <button type="button" onClick={() => setEdit({ ...edit, perms: [...me.perms] })} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gold-deep ring-1 ring-gold/40 hover:bg-gold-pale">
                    كل الصلاحيات
                  </button>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {groups.map((g) => (
                  <div key={g} className="rounded-xl border border-ice-200 bg-white p-3">
                    <p className="mb-2 text-xs font-bold text-gold-deep">{g}</p>
                    <div className="space-y-2">
                      {PERMS.filter((p) => p.group === g).map((p) => {
                        const blocked = !me.perms.includes(p.k) || (!scopedAll && GLOBAL_ONLY.includes(p.k));
                        return (
                          <label key={p.k} className={`flex items-start gap-2 text-sm ${blocked ? "opacity-40" : "cursor-pointer"}`}>
                            <input type="checkbox" disabled={blocked} className="mt-1 h-4 w-4 accent-[var(--gold)]" checked={!blocked && edit.perms.includes(p.k)} onChange={() => togglePerm(p.k)} />
                            <span>{p.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {!scopedAll && <p className="text-[0.7rem] text-mist">الصلاحيات الباهتة عامة لكل الموقع (مثل المنتجات وبوابات الدفع)، وتتاح فقط لحساب «كل الدول».</p>}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

export function PasswordBox({ notify }: { notify: (ok: boolean, m: string) => void }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  async function go() {
    const r = await fetch("/api/admin/password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ current: cur, next }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) return notify(false, j?.error || "تعذّر التغيير");
    setCur("");
    setNext("");
    notify(true, "تم تغيير كلمة المرور ✓");
  }
  return (
    <Card title="كلمة المرور الخاصة بك">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <input type="password" className={inputCls} placeholder="الحالية" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
        <input type="password" className={inputCls} placeholder="الجديدة (٨ أحرف على الأقل)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        <Btn variant="gold" onClick={go} disabled={!cur || next.length < 8}>
          تغيير
        </Btn>
      </div>
    </Card>
  );
}
