# 07 — البناء على Cloudflare (القرار D3 = Cloudflare)

بناءً على طلبك صار المشروع مبنيًا بالكامل على Cloudflare. هذا يعدّل اختيارات `04-architecture.md` كالتالي:

| الطبقة | التصميم الأولي | المطبّق على Cloudflare | السبب |
|---|---|---|---|
| الخادم (API) | NestJS | **Hono على Workers** (`apps/api`) | NestJS لا يعمل جيدًا على Workers. Hono خفيف وسريع ومصمَّم لها |
| قاعدة البيانات | PostgreSQL | **D1 (SQLite)** + Drizzle ORM | خدمة مُدارة داخل Cloudflare بلا خادم إضافي |
| لوحة التحكم | Next.js | **React + Vite** مضمّنة في Worker (`apps/admin`) | لا تحتاج SEO. حزمة صغيرة وسريعة |
| واجهة المتجر | Next.js | **Hono JSX مع عرض من الخادم (SSR)** (`apps/storefront`) | SEO كامل وحجم صغير (≈33KB مضغوط) يناسب حدود Workers |
| الملفات والصور | S3/R2 | **R2** (يحتاج تفعيلًا من لوحة Cloudflare) | — |
| الطوابير | BullMQ/Redis | **Cloudflare Queues + Cron** (المرحلة 3) | — |

## الفصل والأمان

```
المتصفح ─► yuki-store (المتجر)  ──service binding──► yuki-api (خاص، بلا رابط عام) ──► D1
المتصفح ─► yuki-admin (اللوحة)  ──service binding──┘
```

- **`yuki-api` ليس له رابط عام** (`workers_dev: false`). لا يُستدعى إلا من المتجر واللوحة عبر Service Bindings.
- المتجر يمرّر فقط `/api/v1/store/*`، واللوحة تمرّر فقط `/api/v1/admin/*`. أي محاولة للوصول إلى مسارات الإدارة من دومين المتجر تعيد 404 (تم التحقق على البيئة الحية).
- الكوكيز من نفس الأصل (same-origin)، وكوكي اللوحة `SameSite=Strict`.
- الأسرار (`DATA_KEY`، `SETUP_TOKEN`) محفوظة في Cloudflare Secrets، ولا شيء منها في المستودع.

## القيود المعروفة وبدائلها

| القيد | الأثر | الحل |
|---|---|---|
| D1 لا يدعم معاملات تفاعلية (`SELECT … FOR UPDATE`) | تخصيص الأكواد ومنع تكرار الطلب | تحديثات ذرّية مشروطة (`UPDATE … WHERE status='available' … RETURNING`). SQLite كاتب واحد، فلا يُسلَّم كود لعميلين. تُستخدم الطريقة نفسها في عدّاد محاولات OTP |
| Argon2 غير متاح أصليًا في Workers | تجزئة كلمات المرور | PBKDF2-SHA256 بـ 100 ألف تكرار (الحد الأقصى في Workers) + قفل الحساب بعد 5 محاولات + مصادقة ثنائية إلزامية |
| الخطة المجانية: 10ms CPU و100 ألف طلب يوميًا | قد لا تكفي عند النمو | يُنصح بـ **Workers Paid (5$/شهر)** قبل الإطلاق التجاري. تسجيل الدخول اختُبر حيًّا على الخطة المجانية ونجح |
| رفع ملفات Assets عبر وكيل هذه البيئة يفشل (401) | نشر اللوحة | ملفات اللوحة مضمّنة داخل كود الـ Worker (`scripts-embed.mjs`) |
| R2 غير مفعّل في الحساب | رفع الصور من اللوحة | مؤقتًا: إضافة الصور برابط. التفعيل من لوحة Cloudflare: R2 ← Enable |

## النشر

```bash
cd yuki-store && pnpm install
export CLOUDFLARE_ACCOUNT_ID=…   # ويُستخدم توكن Cloudflare API
# قاعدة البيانات (عند وجود ترحيلات جديدة)
cd apps/api && npx wrangler d1 migrations apply yuki-store-db --remote
# النشر بالترتيب: API أولًا
npx wrangler deploy
cd ../storefront && npx wrangler deploy
cd ../admin && pnpm deploy
```

**التراجع:** `npx wrangler rollback` داخل مجلد الـ Worker المعني يعيد الإصدار السابق فورًا.

**الاختبارات:**
- `cd apps/api && npx vitest run`: اختبارات تعمل داخل بيئة Workers الحقيقية (workerd) مع D1، ويُعاد ضبط قاعدة البيانات قبل كل اختبار.
- إضافةً إلى ذلك، يمر اختبار شامل في المتصفح بالمسار التالي: تهيئة المالك ← المصادقة الثنائية ← إضافة قسم ومنتجات ← تعديل الهوية ← المتجر على الكمبيوتر والجوال ← دخول عميل برقم الجوال.

## الروابط الحالية (تجريبية)

| | الرابط |
|---|---|
| المتجر | https://yuki-store.mediatrix.workers.dev |
| لوحة التحكم | https://yuki-admin.mediatrix.workers.dev |

عند ربط دومين YUKI بحساب Cloudflare تُضاف Custom Domains مثل `yukistore.sa` و`admin.yukistore.sa` دون تغيير الكود.
