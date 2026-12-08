import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { parseJson } from "../../lib/http";
import { pushToStaff, saveSubscription, vapidKeys } from "../../lib/push";
import { requireStaff } from "../../lib/session";

const subSchema = z.object({ endpoint: z.string().url().max(1000).startsWith("https://"), keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }) });

/** Admin-panel push notifications: register this device, list devices, send a test. */
export const adminPush = new Hono<AppEnv>()
  .get("/push/key", requireStaff(), async (c) => c.json({ publicKey: (await vapidKeys(c.env)).publicKey }))
  .post("/push/subscribe", requireStaff(), async (c) => {
    const b = await parseJson(c, subSchema);
    await saveSubscription(c.env, c.get("staff").id, b, c.req.header("user-agent") ?? null);
    return c.json({ ok: true }, 201);
  })
  .post("/push/unsubscribe", requireStaff(), async (c) => {
    const b = await parseJson(c, z.object({ endpoint: z.string().max(1000) }));
    await c.env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint=? AND staff_id=?").bind(b.endpoint, c.get("staff").id).run();
    return c.json({ ok: true });
  })
  .get("/push/devices", requireStaff(), async (c) => {
    const r = await c.env.DB.prepare("SELECT endpoint, user_agent ua, created_at createdAt, last_ok_at lastOkAt FROM push_subscriptions WHERE staff_id=? ORDER BY created_at DESC").bind(c.get("staff").id).all();
    return c.json(r.results);
  })
  .post("/push/test", requireStaff(), async (c) => {
    const r = await pushToStaff(c.env, { title: "🔔 تجربة إشعارات يوكي ستور", body: "الإشعارات تعمل على هذا الجهاز. ستصلك هنا الطلبات الجديدة وتذاكر الدعم والتقييمات.", url: "/", tag: "test" }, "dashboard.view");
    return c.json(r);
  });
