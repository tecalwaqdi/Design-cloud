import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** تحقق Meta من عنوان الـ webhook */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("forbidden", { status: 403 });
}

function validSignature(raw: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(header.slice(7));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

type StatusUpdate = { id: string; status: string; errors?: { title?: string; message?: string }[] };

/** تحديثات حالة الرسائل الواردة من WhatsApp Cloud API */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return new NextResponse("invalid signature", { status: 401 });
  let body: { entry?: { changes?: { value?: { statuses?: StatusUpdate[] } }[] }[] };
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("bad request", { status: 400 });
  }
  const statuses = body.entry?.flatMap((e) => e.changes?.flatMap((c) => c.value?.statuses ?? []) ?? []) ?? [];
  for (const s of statuses) {
    if (s.status === "failed") {
      await db.message.updateMany({ where: { providerMessageId: s.id }, data: { status: "FAILED", error: s.errors?.[0]?.message ?? s.errors?.[0]?.title ?? "فشل التسليم" } });
    }
  }
  return NextResponse.json({ ok: true });
}
