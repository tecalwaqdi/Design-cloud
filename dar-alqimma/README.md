# دار القمة 107: موقع بيع الشقق ولوحة التحكم

- الموقع: `/` اختيار الشقة من صورة الواجهة، قائمة الشقق، طلب حجز أو زيارة.
- لوحة التحكم: `/admin` الحالات، العملاء والدفعات، الطلبات، السجل، الإعدادات.
- `public/` الواجهة بلا خطوة بناء · `worker/` الخادم · `db/` مخطط D1 والبيانات التجريبية.

## تشغيل محلي
```sh
npm i && cp .dev.vars.example .dev.vars && npm run setup && npx wrangler dev
```

## النشر على Cloudflare
```sh
npx wrangler d1 create dar-alqimma-db          # ضع الناتج في wrangler.jsonc
npx wrangler d1 migrations apply dar-alqimma-db --remote
npx wrangler deploy
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET         # نص عشوائي طويل
```
الشقق في `db/seed.mjs` تجريبية: لا تضعها في القاعدة المنشورة، وأضف الشقق الحقيقية من اللوحة.

أسماء العملاء وأرقامهم ودفعاتهم لا تخرج من الخادم إلا بعد دخول الإدارة. موقع كل شقة على الصورة محدد في `ROWS` و`BAYS` داخل `public/app.js`.
