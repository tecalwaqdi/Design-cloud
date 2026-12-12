import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { schedule } from "./jobs";

export const templates = {
  otp: { label: "رمز التحقق", body: "رمز التحقق في وصلة: {code}\nصالح لمدة 5 دقائق، لا تشاركه مع أحد." },
  supplier_new_request: {
    label: "طلب جديد للمورد",
    body: "طلب عرض سعر جديد {code}\nالمدينة: {city}\nالسيارة: {car}\nالأصناف: {items}\nبيانات العميل تُكشف بعد اختياره عرضك وسداده رسوم المنصة.",
  },
  supplier_reminder: { label: "تذكير بتقديم العرض", body: "تذكير: الطلب {code} ({car}) بانتظار عرضك." },
  supplier_offer_won: {
    label: "تم اختيار عرضك",
    body: "تم اختيار عرضك {offer} على الطلب {code} 🎉\nالعميل: {customer}\nالجوال: {phone}\nتواصل معه لإتمام البيع.",
  },
  supplier_confirm_sale: { label: "هل تمت عملية البيع؟", body: "هل تمت عملية البيع للطلب {code}؟" },
  supplier_dues: { label: "رابط سداد العمولة", body: "مستحقات المنصة الحالية: {amount}." },
  supplier_credit_warning: {
    label: "تنبيه الاقتراب من حد المديونية",
    body: "اقتربت من حد المديونية ({used} من {limit}). عند بلوغ الحد يتوقف استقبال الطلبات الجديدة مؤقتًا.",
  },
  supplier_suspended: {
    label: "إيقاف مؤقت + رابط سداد",
    body: "تم إيقاف استقبال الطلبات الجديدة مؤقتًا لبلوغ حد المديونية ({used}). يعود التفعيل تلقائيًا بعد السداد.",
  },
  supplier_reactivated: { label: "إعادة التفعيل", body: "تم استلام السداد وإعادة تفعيل استقبال الطلبات. شكرًا لك." },
  customer_new_offers: { label: "وصلتك عروض جديدة", body: "وصلتك {count} عروض على طلبك {code}. قارن واختر الأنسب." },
  customer_offer_expiring: { label: "اختر عرضك قبل انتهائه", body: "تنتهي صلاحية بعض العروض على طلبك {code} خلال ساعات." },
  customer_payment_incomplete: { label: "أكمل الدفع", body: "لم تكتمل عملية الدفع لطلبك {code}. العرض محجوز لك لفترة محدودة." },
  customer_revealed: {
    label: "تفاصيل المورد",
    body: "تم فتح العرض {offer} على طلبك {code}.\nالمورد: {supplier}\nالجوال: {phone}\nالعنوان: {address}",
  },
  customer_confirm_purchase: { label: "هل تم الشراء؟", body: "هل اشتريت القطع لطلبك {code}؟ إجابتك تساعدنا في خدمتك." },
  customer_rate: { label: "قيّم تجربتك", body: "شكرًا لك! قيّم تجربتك مع المورد على طلب {code}." },
  customer_searching: { label: "توسيع البحث", body: "نعمل على توسيع البحث لطلبك {code} لدى موردين إضافيين." },
  admin_alert: { label: "تنبيه الإدارة", body: "تنبيه: {text}" },
} as const;

export type TemplateKey = keyof typeof templates;

type SendInput = {
  to: string;
  recipientType: "customer" | "supplier" | "admin";
  recipientName?: string | null;
  template: TemplateKey;
  vars?: Record<string, string | number>;
  link?: string;
  requestId?: string | null;
  urgent?: boolean;
};

function render(template: TemplateKey, vars: Record<string, string | number> = {}) {
  return templates[template].body.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

function riyadhHour(d = new Date()) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Riyadh", hour: "numeric", hourCycle: "h23" }).format(d));
}

function inQuietHours(start: number, end: number, hour: number) {
  if (start === end) return false;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

function nextQuietEnd(end: number) {
  const now = new Date();
  const hour = riyadhHour(now);
  let hoursToAdd = (end - hour + 24) % 24;
  if (hoursToAdd === 0) hoursToAdd = 24;
  const d = new Date(now.getTime() + hoursToAdd * 3600_000);
  d.setUTCMinutes(5, 0, 0);
  return d;
}

export async function sendWhatsApp(input: SendInput) {
  const s = await getSettings();
  const body = render(input.template, input.vars);
  const provider = process.env.WHATSAPP_DRIVER === "meta" ? "meta" : "log";
  const msg = await db.message.create({
    data: {
      to: input.to,
      recipientType: input.recipientType,
      recipientName: input.recipientName ?? null,
      template: input.template,
      body,
      link: input.link,
      provider,
      requestId: input.requestId ?? null,
    },
  });

  if (!input.urgent) {
    const since = new Date(Date.now() - 24 * 3600_000);
    const sentToday = await db.message.count({ where: { to: input.to, status: "SENT", createdAt: { gte: since } } });
    if (sentToday >= s.messaging.maxPerDay) {
      await db.message.update({ where: { id: msg.id }, data: { status: "SKIPPED", error: "تجاوز الحد اليومي للرسائل" } });
      return msg;
    }
    if (inQuietHours(s.messaging.quietStart, s.messaging.quietEnd, riyadhHour())) {
      await schedule("deliver_message", nextQuietEnd(s.messaging.quietEnd), { messageId: msg.id }, `msg:${msg.id}`);
      return msg;
    }
  }
  await deliver(msg.id);
  return msg;
}

export async function deliver(messageId: string) {
  const msg = await db.message.findUnique({ where: { id: messageId } });
  if (!msg || msg.status !== "QUEUED") return;
  try {
    let providerMessageId: string | null = null;
    if (msg.provider === "meta") {
      providerMessageId = await sendViaMeta(msg.to, msg.template, msg.body, msg.link);
    } else if (process.env.NODE_ENV !== "test") {
      console.info(`[whatsapp:log] → ${msg.to} [${msg.template}] ${msg.body.replace(/\n/g, " | ")}${msg.link ? ` ${msg.link}` : ""}`);
    }
    // رموز التحقق لا تُحفظ نصًا بعد الإرسال
    const body = msg.template === "otp" ? msg.body.replace(/\d{4,8}/g, "••••••") : undefined;
    await db.message.update({ where: { id: msg.id }, data: { status: "SENT", sentAt: new Date(), providerMessageId, ...(body ? { body } : {}) } });
  } catch (e) {
    await db.message.update({ where: { id: msg.id }, data: { status: "FAILED", error: e instanceof Error ? e.message : String(e) } });
  }
}

async function sendViaMeta(to: string, template: string, body: string, link: string | null) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) throw new Error("WhatsApp Cloud API غير مهيأ");
  const text = link ? `${body}\n${link}` : body;
  // الرسائل التي تبدأها المنصة تُرسل بقالب معتمد من Meta يحمل نفس الاسم ومتغير نصي واحد
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: template,
        language: { code: "ar" },
        components: [{ type: "body", parameters: [{ type: "text", text: text.slice(0, 1000) }] }],
      },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message ?? `HTTP ${res.status}`);
  return json.messages?.[0]?.id ?? null;
}
