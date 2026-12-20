import { describe, expect, it } from "vitest";
import { client, setupOwner } from "./helpers";

async function customer(phone: string) {
  const c = client();
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  await c.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "ريم" });
  return c;
}

describe("support tickets", () => {
  it("customer opens a ticket, staff replies (internal notes hidden), unread flags, privacy, close/reopen", async () => {
    const { c: a } = await setupOwner();
    const cu = await customer("0551234567");
    const other = await customer("0559999999");
    expect((await client().get("/v1/store/support/tickets")).status).toBe(401);
    expect((await cu.post("/v1/store/support/tickets", { subject: "مشكلة", body: "الكود لا يعمل", orderNumber: 999 })).status).toBe(422);

    const t = await cu.post("/v1/store/support/tickets", { subject: "الكود لا يعمل", category: "activation", body: "جربت الكود وطلع خطأ" });
    expect(t.status).toBe(201);
    const n = t.json.number;
    expect(n).toBe(1001);
    expect((await other.get(`/v1/store/support/tickets/${n}`)).status).toBe(404); // other customers can't read it

    const list = (await a.get("/v1/admin/support?status=active")).json;
    expect(list.counts.open).toEqual({ total: 1, unread: 1 });
    expect(list.items[0]).toMatchObject({ number: n, unread: true, categoryLabel: "التفعيل والاستخدام", customer: { name: "ريم" } });
    const id = list.items[0].id;
    expect((await a.get("/v1/admin/dashboard/overview")).json.attention.tickets).toBe(1);

    await a.post(`/v1/admin/support/${id}/messages`, { body: "عميل قديم، عوّضه", internal: true });
    await a.post(`/v1/admin/support/${id}/messages`, { body: "أرسلنا لك كودًا بديلًا" });
    const detail = (await a.get(`/v1/admin/support/${id}`)).json;
    expect(detail.status).toBe("answered");
    expect(detail.messages.map((m: any) => [m.authorType, m.internal])).toEqual([["customer", false], ["staff", true], ["staff", false]]);

    expect((await cu.get("/v1/store/support/unread")).json.unread).toBe(1);
    const mine = (await cu.get(`/v1/store/support/tickets/${n}`)).json;
    expect(mine.statusLabel).toBe("تم الرد");
    expect(mine.messages.map((m: any) => m.body)).toEqual(["جربت الكود وطلع خطأ", "أرسلنا لك كودًا بديلًا"]); // no internal note
    expect(JSON.stringify(mine)).not.toContain("عوّضه");
    expect((await cu.get("/v1/store/support/unread")).json.unread).toBe(0);

    await cu.post(`/v1/store/support/tickets/${n}/close`);
    expect((await cu.get(`/v1/store/support/tickets/${n}`)).json.status).toBe("closed");
    await cu.post(`/v1/store/support/tickets/${n}/messages`, { body: "رجعت المشكلة" });
    expect((await a.get(`/v1/admin/support/${id}`)).json.status).toBe("open");
    await a.patch(`/v1/admin/support/${id}`, { status: "closed", priority: "high" });
    const after = (await a.get(`/v1/admin/support/${id}`)).json;
    expect(after).toMatchObject({ status: "closed", priority: "high" });
    expect(after.messages.at(-1)).toMatchObject({ authorType: "system" });
  });
});
