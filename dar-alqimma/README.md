# دار القمة: إدارة الشقق وإرسالها للعملاء

أداة خاصة بصاحب العقار، وليست موقعًا عامًا.

- **الشقق والمباني والعملاء والإعدادات** خلف كلمة مرور.
- **`/s/<رمز>`** صفحة شقة واحدة للعميل: صورها ومواصفاتها، مع السعر أو بدونه حسب الرابط، وتظهر بصورتها في واتساب. إيقاف الرابط من صفحة الشقة.
- `public/share.js` يحدد ما يراه العميل (`publicUnit`) · `worker/` الخادم · `db/` مخطط D1 والبيانات التجريبية. الصور تُصغّر في المتصفح وتُحفظ في D1.

## تشغيل محلي
```sh
npm i && cp .dev.vars.example .dev.vars && npm run setup && npx wrangler dev
```

## النشر على Cloudflare
```sh
npx wrangler d1 create dar-alqimma-db          # ضع الناتج في wrangler.jsonc
npx wrangler d1 migrations apply dar-alqimma-db --remote
npm run deploy
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET         # نص عشوائي طويل
```
تغيير كلمة المرور من «الإعدادات». إذا نُسيت: احذف الصف من جدول `auth` فتعود `ADMIN_PASSWORD` للعمل.

بيانات `db/seed.mjs` تجريبية، لا تضعها في القاعدة المنشورة.

في المباني التي يضيفها المالك يضع الأرقام بنفسه على أول صورة (`map` في بيانات المبنى).

موقع كل شقة على صورة المبنى 107 محدد في `ROWS` و`BAYS` داخل `public/app.js`.
