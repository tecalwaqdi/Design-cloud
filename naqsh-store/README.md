# نقش — تحويل متجر «يوكي ستور» على سلة إلى متجر عقيق

تاريخ التنفيذ: 2026-11-28

## ما تم
- نسخة ثيم جديدة «نقش — هوية العقيق» (version 635451406) أصبحت هي الافتراضية والمنشورة.
  - الرئيسية: سلايدر 3 بنرات (`out/banner_w1/w2/w6.jpg`)، شريط «في كلِّ خاتمٍ حكاية — قريباً» (`out/strip*.jpg`)، قسم 6 مشاهد (`out/wide_w*.jpg`).
  - الشريط العلوي والتذييل داكنان، وصور المنتجات بوضع «cover».
- تم إخفاء (وليس حذف) 10 منتجات اشتراكات رقمية، والثلاثة الباقية كانت مخفية أصلاً.
- لون الهوية أصبح `#2B1A12` ووصف المتجر بالعربي تغيّر.

## ما يحتاج التاجر يدوياً (OTP من سلة)
- اسم المتجر: «نقش» / «NAQSH».
- الشعار: `out/logo.png` — الأيقونة: `out/favicon.png`.
- إخفاء تصنيفات الاشتراكات القديمة (لا توجد أداة لها هنا).

## الرجوع للتصميم القديم
- النسخة القديمة «اساسي نهاري» (version 198752863) ما زالت موجودة؛ نشرها يعيد الشكل القديم.
- حالات المنتجات قبل التغيير في `backup/identity_before.json`، والاسم والوصف والشعار القديم كذلك.

## ملاحظة
الصور مستضافة حالياً على GitHub (فرع `claude/optimistic-dirac-x4zml6`). لا تحذف الفرع، أو ارفع الصور من لوحة سلة لتُستضاف على CDN سلة.

## التحديث 2 — بنرات متحركة واستضافة على Cloudflare
- كل صور الواجهة صارت WebP متحركة (حلقة 4 ثوانٍ): تقريب بطيء، توهّج من الفص، ذرات ذهبية، دخان، لمعة ضوء، وبريق على العنوان (`src/motion.html` + `src/render_motion.cjs` → `motion/`).
- الاستضافة: Worker اسمه `naqsh-media` على حساب Cloudflare (yukistore) يقرأ من Workers KV `105b6da95c534f5d9106e24385463afc`:
  `https://naqsh-media.yukistore.workers.dev/<file>` (`cdn/worker.js`, `cdn/wrangler.jsonc`).
- رفع ملف جديد: `wrangler kv key put <name> --path <file> --namespace-id 105b6da95c534f5d9106e24385463afc --remote`.
- أُضيف قسم «خلفية المتجر» (parallax) بخلفية السجادة.

## التحديث 3 — المنتجات والثيم الداكن (2026-11-28)
- حُذف Worker `naqsh-media` ومخزن KV من حساب Cloudflare الخاص بيوكي (yukistore). لم يُلمس yuki-store / yuki-api / yuki-admin.
- 10 منتجات خواتم (99–299 ر.س، 5 قطع، 15 غرام) بصور على CDN سلة:
  869507403 (99) · 1602613077 (119) · 1427393616 (129) · 478267484 (149) · 168826207 (169) · 1569558875 (179) · 1817614499 (199) · 1709565358 (229) · 28255144 (259) · 760308138 (299)
- الثيم المنشور: «نقش — الداكن» (كليك، version 494743554) بالوضع الداكن الثابت. لون الهوية #C8A052.
- قائمة الرأس: الرئيسية + 4 خواتم. قائمة الذيل: الرئيسية.
- نسخة الرائد «نقش — هوية العقيق» (635451406) غير منشورة، وصورها كانت على الـ Worker المحذوف.
- ملفات الرفع اليدوي: `upload/naqsh_salla_upload.zip` مع `00_طريقة_الرفع.txt`.

## التحديث 4 — «نقش — العاجي الفاخر» (رائد Twig، 635451406) منشور
- الرئيسية: سلايدر محسّن متحرك النص (5 شرائح من صور المنتجات على CDN سلة) → مميزات (قطع محدودة، دفع آمن، شحن) → منتجات مع خلفية (6) → تشكيلة نقش (أحدث 12) → لكل خاتم مشهده (6) → بارالاكس العود.
- السلايدر والبانر العريض القديمان مخفيان حتى تُرفع البنرات المتحركة الجديدة (بالرمز الجديد) من `upload/`.
- «نقش — الداكن» (كليك) غير منشور الآن.

## Update 5 — copy, SEO, navigation (2026-11-29)
- All 10 products: story-led descriptions (facts unchanged), "الإصدار: 5 قطع فقط", care section,
  SEO title + meta description, image label «إصدار محدود». Salla quality score 51 → 63/64.
  Side effect of the API PUT: `show_in_app` turned off on all 10 (web channel unaffected) — re-enable in dashboard if the Salla app channel is used.
  Product URLs now follow the SEO title (menu links use product ids, unaffected).
- Homepage order: slider → مختارات (bg) → تشكيلة نقش → parallax story → store features.
- Header + footer menus: added «كل الخواتم» → category 2013001828.
- Size guide page: size-guide/index.html (published privately as an artifact).
- Custom CSS/JS motion layer: salla-custom/ (to paste in Salla dashboard).

## Update 6 — calmer homepage (2026-11-29)
- Hero slider 5 → 2 slides (brand + "from 99"). Hidden: «مختارات نقش» (778590629) and the products carousel (819592538).
- New fixed_products grid 1627679729 «المجموعة الأولى» = category خواتم عقيق, 10 items.
- Order: hero → trust strip (features) → collection grid → brand story (parallax).
- CSS: trust strip as one 3-column row; quieter card buttons; audit fixes (wishlist, spacing, price font, menu, footer).

## Update 7 — animated banner hero (2026-11-29)
- photos_slider 730796856 now holds the 4 animated GIF banners (uploaded by merchant), linked: أصالة→760308138, العود→1709565358 (العسلي), جمرة→869507403, الصنعة→category 2013001828. Shown first; enhanced slider 213805653 hidden.
- CSS: full-bleed single banner on mobile.

## Update 8 — sizes (2026-11-29)
- In-store size guide modal (product pages, footer link, #size-guide).
- Required size picker (7–13, half sizes) on product pages; size sent as cart-item note "المقاس: X" (verified in cart). Stock stays 5 per design (no variants).
- Product-card buttons relabelled «اختر مقاسك» and open the product page.
- pages/صفحات_نقش.txt: ready-to-paste info pages.

## Update 9 — speed (2026-11-29)
- Homepage measured at ~15 MB (GIF banners 8 MB, full-size product originals 0.5–2.8 MB each).
- All 10 products: light 562x1000 copy added as main image (webp 18–48 KB; PNG ones ~400–500 KB). Old originals hidden in the product gallery by JS (dedupeGallery).
- Story section background → light copy; its button linked.
- JS: removed splash + page-fade delay; faster reveal; fonts trimmed (Amiri 700, Plex 400/700); no infinite slider zoom; no backdrop blur.
- JS fixLinks: design-API links saved as redirect/manual/<id> (410) are rewritten to redirect/products|categories.
- motion/naqsh_banners_fast.zip: static JPG banners (~70 KB each, CSS light-sweep motion) + lighter GIFs.

## Update — picks first (2026-12-11)
- «مختارات نقش» (778590629) shown again as the first product row, right after the trust strip.
- Its 8 products: الملك، المِشكاة، التاج، المحراب، القرص، الغابة، الجديلة، الشهد.
- Order: slider → features → مختارات نقش → خواتم نقش → colour rows → النخبة → reviews.
