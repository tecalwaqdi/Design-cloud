# موقع روف الخليج — Roof Gulf static site

موقع ثابت (HTML/CSS) جاهز للنشر على Cloudflare Workers (Static Assets) على الدومين roofgulf.com.

## النشر
```bash
cd roof-gulf-site
npx wrangler deploy
```
- الحساب: Info@roof-gulf.com's Account (`8eae51450ae2f523d4bacc18d1bd4fe3`)
- الدومين: `roofgulf.com` و `www.roofgulf.com` (Custom Domains — تُنشأ سجلات DNS تلقائياً)

## الملفات
- `public/` صفحات الموقع والأصول (الخطوط محلية، الأيقونات SVG مضمّنة).
- `wrangler.jsonc` إعداد النشر.
- لتعديل المحتوى: عدّل ملفات `public/**/index.html` مباشرة.
