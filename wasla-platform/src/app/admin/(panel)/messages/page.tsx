import type { Metadata } from "next";
import type { MessageStatus, Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin, can } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { ActionButton, RunJobsButton } from "@/components/admin/client";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { retryMessage, runJobsNow } from "../../actions";
import { templates } from "@/server/whatsapp";
import { dateTime, maskPhone } from "@/lib/format";
import type { Tone } from "@/lib/status";

export const metadata: Metadata = { title: "رسائل واتساب — الإدارة" };
const SIZE = 40;
const statusMap: Record<string, { label: string; tone: Tone }> = { QUEUED: { label: "مجدولة", tone: "amber" }, SENT: { label: "مُرسلة", tone: "green" }, FAILED: { label: "فشلت", tone: "red" }, SKIPPED: { label: "متجاوزة", tone: "gray" } };
const who: Record<string, string> = { customer: "عميل", supplier: "مورد", admin: "إدارة" };

export default async function AdminMessages({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; template?: string; page?: string }> }) {
  const admin = await requireAdmin("messages");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.MessageWhereInput = {};
  if (sp.status && sp.status in statusMap) where.status = sp.status as MessageStatus;
  if (sp.template) where.template = sp.template;
  if (sp.q) where.OR = [{ recipientName: { contains: sp.q, mode: "insensitive" } }, { body: { contains: sp.q, mode: "insensitive" } }];
  const since = new Date(Date.now() - 86400_000);
  const [total, rows, groups, pendingJobs, failedJobs] = await Promise.all([
    db.message.count({ where }),
    db.message.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
    db.message.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: true }),
    db.job.count({ where: { status: "PENDING" } }),
    db.job.count({ where: { status: "FAILED" } }),
  ]);
  const c = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
  return (
    <>
      <PageTitle title="رسائل واتساب" subtitle={`المزود الحالي: ${process.env.WHATSAPP_DRIVER === "meta" ? "WhatsApp Cloud API" : "سجل داخلي (تطوير)"}`} action={can(admin.role, "settings") ? <RunJobsButton run={runJobsNow} /> : undefined} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi accent="navy" label="مُرسلة (24 س)" value={c("SENT")} />
        <Kpi label="مجدولة (ساعات الهدوء)" value={c("QUEUED")} />
        <Kpi label="فشلت" value={c("FAILED")} />
        <Kpi label="متجاوزة (الحد اليومي)" value={c("SKIPPED")} />
        <Kpi accent="gold" label="مهام بالانتظار" value={pendingJobs} hint={`${failedJobs} فاشلة`} />
      </div>
      <FilterBar
        q={sp.q}
        placeholder="اسم المستلم أو نص الرسالة"
        selects={[
          { name: "status", value: sp.status, all: "كل الحالات", options: Object.entries(statusMap).map(([value, v]) => ({ value, label: v.label })) },
          { name: "template", value: sp.template, all: "كل القوالب", options: Object.entries(templates).map(([value, v]) => ({ value, label: v.label })) },
        ]}
      />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد رسائل" /> : (
          <ul className="divide-y divide-navy-50">
            {rows.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-4 px-5 py-3.5">
                <div className="w-44 shrink-0 text-xs">
                  <p className="font-semibold text-navy-800">{m.recipientName ?? "—"}</p>
                  <p className="text-navy-400">{who[m.recipientType] ?? m.recipientType} • <span dir="ltr">{maskPhone(m.to)}</span></p>
                  <p className="mt-1 text-navy-400">{dateTime(m.createdAt)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-[11px] font-semibold text-navy-400">{templates[m.template as keyof typeof templates]?.label ?? m.template}</p>
                  <p className="max-w-2xl whitespace-pre-line rounded-2xl rounded-tr-sm bg-[#e7f6ee] px-3.5 py-2 text-sm text-navy-900">{m.template === "otp" ? m.body.replace(/\d{4,8}/g, "••••••") : m.body}{m.link && <span className="mt-1 block truncate text-xs text-sky-700" dir="ltr">{m.link}</span>}</p>
                  {m.error && <p className="mt-1 text-xs text-red-600">{m.error}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge tone={statusMap[m.status].tone} dot>{statusMap[m.status].label}</Badge>
                  {["FAILED", "SKIPPED"].includes(m.status) && <ActionButton run={retryMessage.bind(null, m.id)}>إعادة إرسال</ActionButton>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, status: sp.status, template: sp.template }} />
      </Card>
    </>
  );
}
