import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Table } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { dateTime } from "@/lib/format";

export const metadata: Metadata = { title: "سجل التدقيق — الإدارة" };
const SIZE = 50;
const actorLabel: Record<string, string> = { admin: "إدارة", supplier: "مورد", customer: "عميل", system: "النظام" };

export default async function AdminAudit({ searchParams }: { searchParams: Promise<{ q?: string; actor?: string; page?: string }> }) {
  await requireAdmin("audit");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.AuditLogWhereInput = {};
  if (sp.actor && sp.actor in actorLabel) where.actorType = sp.actor;
  if (sp.q) where.OR = [{ action: { contains: sp.q, mode: "insensitive" } }, { actorName: { contains: sp.q, mode: "insensitive" } }, { entityId: sp.q }];
  const [total, rows] = await Promise.all([db.auditLog.count({ where }), db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE })]);
  return (
    <>
      <PageTitle title="سجل التدقيق" subtitle="كل العمليات الحساسة مسجلة ولا يمكن تعديلها" />
      <FilterBar q={sp.q} placeholder="الإجراء، المنفذ، أو معرّف السجل" selects={[{ name: "actor", value: sp.actor, all: "كل المنفذين", options: Object.entries(actorLabel).map(([value, label]) => ({ value, label })) }]} />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد سجلات" /> : (
          <Table head={["الوقت", "المنفذ", "الإجراء", "السجل", "التفاصيل"]}>
            {rows.map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap text-xs">{dateTime(a.createdAt)}</td>
                <td><Badge tone={a.actorType === "admin" ? "navy" : "gray"}>{actorLabel[a.actorType] ?? a.actorType}</Badge> <span className="text-xs">{a.actorName}</span></td>
                <td className="font-mono text-xs font-semibold" dir="ltr">{a.action}</td>
                <td className="text-xs">{a.entity}{a.entityId && <span className="block max-w-40 truncate font-mono text-navy-400" dir="ltr">{a.entityId}</span>}</td>
                <td className="max-w-xs truncate font-mono text-[11px] text-navy-500" dir="ltr">{a.details ? JSON.stringify(a.details) : ""}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, actor: sp.actor }} />
      </Card>
    </>
  );
}
