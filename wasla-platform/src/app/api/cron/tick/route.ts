import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { runDueJobs } from "@/server/job-runner";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const r = await runDueJobs(100);
  return NextResponse.json({ ok: true, ...r, at: new Date().toISOString() });
}
