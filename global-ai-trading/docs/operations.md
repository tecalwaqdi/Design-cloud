# التشغيل وإدارة الخادم

## جهازك: تجربة محلية

تحتاج Node.js 22 وDocker وPython 3.11 أو أحدث.

```bash
./scripts/dev.sh up        # أول مرة تستغرق دقائق
./scripts/dev.sh status    # أو: logs api   أو: down
```

يطبع الأمر العنوان `http://localhost:3000` ورمز إنشاء المالك. كل شيء يستمع على جهازك فقط.

## تجربة مجانية في المتصفح: GitHub Codespaces

افتح [هذا الرابط](https://github.com/codespaces/new?hide_repo_select=true&ref=claude%2Felegant-fermi-n2w5xb&repo=1459692375&devcontainer_path=.devcontainer%2Fglobal-ai-trading%2Fdevcontainer.json) واضغط Create codespace. تفتح المنصة على رابط خاص لا يراه غيرك، ويظهر رمز إنشاء المالك في الطرفية. للمحاكاة فقط: يتوقف الجهاز عند الخمول، وتتوقف معه الأتمتة، وحذفه يحذف بياناته.

## خادم: تجريبي (staging) أو إنتاج

**أسهل طريقة:** خادم Ubuntu جديد، وأمر واحد بصلاحية root:

```bash
curl -fsSL https://raw.githubusercontent.com/tecalwaqdi/design-cloud/claude/elegant-fermi-n2w5xb/global-ai-trading/scripts/install.sh -o install.sh && bash install.sh
```

يثبّت Docker، ويشغّل المنصة، ويصدر شهادة HTTPS ويجددها. دون نطاق يستخدم عنواناً مجانياً مثل `1-2-3-4.sslip.io`. لنطاقك الخاص: وجّهه للخادم ثم `bash install.sh trade.example.com`. إعادة تشغيله تعني التحديث. المجلد: `/opt/global-ai-trading/global-ai-trading`.

**الطريقة اليدوية:** تحتاج Docker وGit ونطاقاً يشير إلى الخادم. النسختان منفصلتان تماماً: قاعدة ومفاتيح ومنافذ وشبكات.

```bash
./scripts/server.sh production init trading.example.com   # مرة واحدة: كلمات سر ومفتاح رئيسي وشهادة مؤقتة
./scripts/server.sh production cert fullchain.pem privkey.pem
./scripts/server.sh production up
```

- انسخ `var/production/master.key` إلى مكان آمن **بعيد عن النسخ الاحتياطية**. ضياعه يعني ضياع كل المفاتيح المحفوظة والنسخ.
- المنفذان 80 و443 فقط مفتوحان للخارج. منفذ المراقب 4200 على الخادم نفسه.
- الشهادة المؤقتة تجعل المتصفح يحذّر. مجلد `var/production/acme` معروض لمن يستخدم certbot بطريقة webroot.

| المهمة | الأمر |
|---|---|
| الحالة والسجلات | `server.sh production status` ، `logs worker` |
| تحديث | `git pull` ثم `server.sh production update`. ينسخ القاعدة أولاً |
| تراجع | `versions` ثم `rollback <الإصدار>` |
| نسخة احتياطية | `backup`، وهناك نسخة يومية تلقائية |
| فحص سلامة التدقيق | `cli audit-verify` |
| استعادة المالك | `cli owner-recover`. تُنهي كل الجلسات |
| تبديل المفتاح الرئيسي | `cli rekey <ملف المفتاح الجديد داخل المجلد>` |

**التراجع وقاعدة البيانات:** يعيد `rollback` صور البرنامج فقط. الترحيلات هنا تضيف ولا تحذف، فيعمل الإصدار السابق على القاعدة الجديدة. إن أزال ترحيل مستقبلي عموداً فاستعد النسخة التي أخذها `update`.

## الإيقاف دون اللوحة

أي طريقة من هذه تكفي، وكلها تبقى سارية بعد إعادة التشغيل:

```bash
./scripts/server.sh production halt "سبب"
curl -X POST -H "Authorization: Bearer $EMERGENCY_TOKEN" http://127.0.0.1:4200/halt
touch var/production/state/HALT
```

الاستئناف: طابق الحسابات من اللوحة، ثم `cli halt-file-clear` إن وُجد الملف، ثم «استئناف» من صفحة الإيقاف. لا يوجد استئناف عن بعد عبر المراقب.

## الاستعادة من نسخة

```bash
./scripts/server.sh production restore gat-….dump.enc
```

يطلب كلمة مرور المالك وكتابة RESTORE، ويوقف التداول، ويُبقي القاعدة السابقة باسم `gat_before_…`، ويحوّل كل أمر منتظر إلى «ممنوع» ويسحب التفويضات. بعدها طابق كل حساب ثم استأنف.

## Interactive Brokers

شغّل IB Gateway بنفسك وسجّل الدخول. من داخل الحاويات لا يكون العنوان `127.0.0.1`: استخدم عنوان الجهاز الذي يعمل عليه البرنامج، وأضف عنوان الخادم إلى قائمة العناوين الموثوقة في إعدادات API داخله. منفذ التجريبي المعتاد 4002.

## المراقبة

- `GET /api/health` للوكيل العكسي. المراقب على 4200 يرد بـ 503 عند تأخر أي خدمة، ويصلح لمراقب خارجي عبر نفق.
- عند إدخال `WATCHDOG_TELEGRAM_TOKEN` و`WATCHDOG_TELEGRAM_CHAT` ينبّهك المراقب مباشرة حتى لو تعطلت المنصة كلها.
- توقف الخادم نفسه لا يكتشفه برنامج يعمل عليه. وجّه خدمة مراقبة خارجية إلى `https://نطاقك/api/health`.

## الاختبارات

```bash
pnpm --filter @gat/api build && pnpm --filter @gat/api test   # الخادم. تحتاج dev.sh up أو docker-compose.dev.yml
(cd services/quant && uv run pytest)
pnpm --filter @gat/browser-worker test
pnpm --filter @gat/web test
node apps/web/e2e/run.mjs                                      # المتصفح، على نسخة معزولة
node apps/web/e2e/run.mjs first-trade.mjs ../../../scripts/load.mjs   # الحمل
```

ملف CI في `.github/workflows/global-ai-trading.yml` عند جذر المستودع. لا ينشر شيئاً ولا يحمل مفاتيح.

الإعدادات كلها موثقة في `.env.example`، وواجهة API في `docs/openapi.json`.
