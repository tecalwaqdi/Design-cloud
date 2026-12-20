import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv, Env } from "./env";
import { ApiError } from "./lib/http";
import { adminAuth } from "./routes/admin/auth";
import { adminCatalog } from "./routes/admin/catalog";
import { adminMisc } from "./routes/admin/misc";
import { adminPages } from "./routes/admin/pages";
import { adminOrders } from "./routes/admin/orders";
import { adminWhatsapp } from "./routes/admin/whatsapp";
import { adminGrowth } from "./routes/admin/growth";
import { adminMarketing } from "./routes/admin/marketing";
import { adminOffers } from "./routes/admin/offers";
import { storeOrders } from "./routes/store/orders";
import { webhooks } from "./routes/webhooks";
import { adminMedia, adminMediaImport, storeMedia } from "./routes/media";
import { runMediaImport } from "./lib/media";
import { storeEngage } from "./routes/store/engage";
import { storeSupport } from "./routes/store/support";
import { storeLoyalty } from "./routes/store/loyalty";
import { adminLoyalty } from "./routes/admin/loyalty";
import { adminGroups } from "./routes/admin/groups";
import { adminPush } from "./routes/admin/push";
import { adminSms } from "./routes/admin/sms";
import { adminSupport } from "./routes/admin/support";
import { sweepPayments } from "./lib/orders";
import { adminStaff } from "./routes/admin/staff";
import { storeAuth } from "./routes/store/auth";
import { storeCatalog } from "./routes/store/catalog";

const app = new Hono<AppEnv>();

app.use("*", secureHeaders());

// CSRF defence: POSTs must be JSON. Cross-site HTML forms cannot send JSON, and PUT/PATCH/DELETE always need a
// CORS preflight, which this API never grants.
app.use("/v1/*", async (c, next) => {
  if (c.req.method === "POST") {
    const ct = c.req.header("content-type") ?? "";
    if (!ct.startsWith("application/json")) throw new ApiError(415 as 400, "unsupported_media_type", "يجب إرسال JSON");
  }
  await next();
});

app.get("/health", (c) => c.json({ ok: true, env: c.env.ENVIRONMENT }));

app.route("/v1/admin/auth", adminAuth);
app.route("/v1/admin", adminStaff);
app.route("/v1/admin", adminCatalog);
app.route("/v1/admin", adminMisc);
app.route("/v1/admin", adminPages);
app.route("/v1/admin", adminOrders);
app.route("/v1/admin", adminWhatsapp);
app.route("/v1/admin", adminGrowth);
app.route("/v1/admin", adminMarketing);
app.route("/v1/admin", adminOffers);
app.route("/v1/admin", adminSupport);
app.route("/v1/admin", adminLoyalty);
app.route("/v1/admin", adminGroups);
app.route("/v1/admin", adminPush);
app.route("/v1/admin", adminSms);
app.route("/v1/store/auth", storeAuth);
app.route("/v1/store", storeCatalog);
app.route("/v1/store", storeOrders);
app.route("/v1/store", storeEngage);
app.route("/v1/store", storeSupport);
app.route("/v1/store", storeLoyalty);
app.route("/v1/webhooks", webhooks);
app.route("/v1/admin", adminMedia);
app.route("/v1/admin", adminMediaImport);
app.route("/v1/store", storeMedia);

app.notFound((c) => c.json({ error: { code: "not_found", message: "غير موجود" } }, 404));
app.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: { code: err.code, message: err.message } }, err.status);
  console.error(err);
  return c.json({ error: { code: "internal", message: "حدث خطأ غير متوقع" } }, 500);
});

export default {
  fetch: app.fetch,
  /** Every minute: poll pending payments (Zero has no webhook). At minute 17: housekeeping. */
  async scheduled(e: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(sweepPayments(env).then((r) => r.checked + r.expired + r.late > 0 && console.log("payments sweep", r)));
    ctx.waitUntil(runMediaImport(env).then((j) => j && console.log("media import", j.status, j.moved, j.failed.length)).catch((e) => console.error("media import", e)));
    if (new Date(e.scheduledTime).getUTCMinutes() !== 17) return;
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM staff_sessions WHERE expires_at < ?").bind(now),
      env.DB.prepare("DELETE FROM customer_sessions WHERE expires_at < ?").bind(now),
      env.DB.prepare("DELETE FROM otp_challenges WHERE expires_at < ?").bind(now - 86400_000),
      env.DB.prepare("DELETE FROM rate_limits WHERE reset_at < ?").bind(now),
    ]);
  },
} satisfies ExportedHandler<Env>;

export { app };
