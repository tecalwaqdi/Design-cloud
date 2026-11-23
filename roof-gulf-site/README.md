# موقع روف الخليج — Roof Gulf

موقع عربي على Cloudflare Workers بالدومين roofgulf.com، مع لوحة تحكم لتعديل المحتوى على **https://roofgulf.com/admin**.

## كيف يعمل
- الـ Worker (`worker/index.js`) يبني الصفحات من المحتوى المحفوظ في Cloudflare KV (`CONTENT`).
  إن لم يُحفظ شيء بعد، يُستخدم المحتوى الأصلي في `worker/defaults.js`.
- لوحة التحكم `/admin` محمية بكلمة مرور، وتتيح تعديل: معلومات الشركة، نصوص الصفحات، الخدمات، المشاريع، الإحصائيات، نقاط التميّز، وتغيير كلمة المرور.
- الملفات الثابتة (التنسيق، الخطوط، الشعار، `site.js`، ملفات اللوحة) في `public/assets/`، وتُضمَّن في الـ Worker عند النشر عبر `build.py`.

## الملفات
- `worker/render.js` قوالب الصفحات.
- `worker/defaults.js` المحتوى الأصلي (يُستعاد من اللوحة: الحساب ← استعادة المحتوى الأصلي).
- `worker/icons.js` أيقونات Tabler (MIT) المتاحة للاختيار.
- `public/assets/style.css` و `site.js` تصميم وحركات الموقع، `admin.css` و `admin.js` واجهة اللوحة.

## النشر
```bash
cd roof-gulf-site
npx wrangler deploy        # يشغّل python3 build.py تلقائياً
```
الأسرار (مرة واحدة): `npx wrangler secret put SESSION_SECRET` و `npx wrangler secret put ADMIN_PASSWORD`.
بعد تغيير كلمة المرور من اللوحة، تُحفظ في KV وتتقدّم على `ADMIN_PASSWORD`.

للتجربة محلياً: أنشئ `.dev.vars` فيه `ADMIN_PASSWORD=...` و `SESSION_SECRET=...` ثم `npx wrangler dev`.
