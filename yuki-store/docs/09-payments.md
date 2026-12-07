# الدفع الإلكتروني — N-Genius (Network International، السعودية)

## الوضع الحالي
- الدفع يعمل عبر **صفحة الدفع المستضافة** من N-Genius (تحويل إلى paypage.ksa.ngenius-payments.com): مدى، فيزا، ماستركارد، Apple Pay.
- ميزة **الدفع داخل الموقع** (بطاقة بتصميم المتجر بدون تحويل) مبنية ومنشورة لكنها **غير مفعّلة** لأن مفتاح Hosted Session لم يُحفظ بعد.
  - بدون المفتاح: `GET /api/v1/store/payment-config` يرجع `{"embedded":null}`، فيستمر المتجر على الصفحة المستضافة تلقائياً.

## تفعيل الدفع داخل الموقع لاحقاً
1. بوابة N-Genius ← Settings ← Integration ← Service accounts ← **Add service account**، والنوع **Hosted Session Service Account**. انسخ المفتاح.
2. لوحة التحكم ← الإعدادات ← الدفع الإلكتروني:
   - الصق المفتاح في خانة **«مفتاح الدفع داخل الموقع (Hosted Session)»**.
   - تأكد أن خيار **«الدفع بالبطاقة داخل الموقع»** مفعّل، ثم احفظ.
3. اطلب طلب تجربة بريال واحد. زر الدفع ينقلك الآن إلى `/pay/{رقم الطلب}` داخل المتجر:
   - حقول البطاقة.
   - تحقق 3-D Secure في نافذة منبثقة.
   - زر Apple Pay أو صفحة البنك كبديل.
4. للرجوع للوضع السابق: ألغِ خيار «الدفع بالبطاقة داخل الموقع» أو امسح المفتاح.

## ملاحظات تقنية
- يُحمَّل الـ SDK من `https://paypage.ksa.ngenius-payments.com/hosted-sessions/sdk.js`.
- مسارات الـ API:
  - `POST /api/v1/store/orders/:number/pay/session` (sessionId ← عملية PURCHASE من الخادم).
  - `POST /api/v1/store/orders/:number/pay/page` (رابط الصفحة المستضافة كبديل).
- Apple Pay داخل الموقع يحتاج Apple Merchant ID وتوثيق النطاق، لذلك يبقى عبر الصفحة المستضافة.
- قد يرفض Akamai لدى N-Genius بعض الطلبات القادمة من خوادم Cloudflare (Access Denied). الحل: طلب من دعم N-Genius السماح بالوصول.
- الاختبارات في `apps/api/test/ngenius-embedded.test.ts`.
