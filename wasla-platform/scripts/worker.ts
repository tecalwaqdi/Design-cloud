/**
 * عامل المهام المستقل: يستدعي نقطة /api/cron/tick دوريًا.
 * يُستخدم عند تشغيل أكثر من نسخة من الخادم مع JOBS_INLINE=false.
 *   npm run worker
 */
const base = process.env.APP_URL ?? "http://localhost:3000";
const secret = process.env.CRON_SECRET;
const every = Number(process.env.WORKER_INTERVAL_MS ?? 15_000);

if (!secret) {
  console.error("CRON_SECRET غير معرّف");
  process.exit(1);
}

async function tick() {
  try {
    const res = await fetch(`${base}/api/cron/tick`, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) console.error(`[worker] ${res.status}`, json);
    else if (json.processed) console.info(`[worker] نُفذت ${json.processed} مهمة`);
  } catch (e) {
    console.error("[worker] تعذر الاتصال:", e instanceof Error ? e.message : e);
  }
}

console.info(`[worker] يعمل كل ${every / 1000} ث على ${base}`);
void tick();
setInterval(tick, every);
