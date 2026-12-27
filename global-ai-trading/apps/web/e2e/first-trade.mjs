// Drives the real interface from an empty install to a filled virtual buy and sell.
// ORIGIN and SETUP_TOKEN come from the environment. SHOTS=<folder> also saves pictures for the guide.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
export const ORIGIN = process.env.ORIGIN ?? 'http://localhost:3000', SHOTS = process.env.SHOTS;
export const OWNER = { email: 'owner@example.com', password: 'Demo-owner-2027x', name: 'مالك تجريبي' };
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch(), ctx = await b.newContext({ ignoreHTTPSErrors: process.env.INSECURE_TLS === '1', locale: 'ar', viewport: { width: 1360, height: 860 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) }), p = await ctx.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/401|422|409|403/.test(m.text()) && errors.push(m.text()));
p.setDefaultTimeout(15_000);
const shot = (n) => SHOTS && p.waitForTimeout(500).then(() => p.screenshot({ path: `${SHOTS}/${n}.png` }));
const btn = (n) => p.getByRole('button', { name: n, exact: true });
try {
  await p.goto(`${ORIGIN}/setup`);
  await p.waitForLoadState('networkidle');
  if (p.url().includes('/setup')) {
    await shot('01-setup');
    await p.getByLabel('رمز التهيئة').fill(process.env.SETUP_TOKEN); await p.getByLabel('الاسم').fill(OWNER.name); await p.getByLabel('البريد الإلكتروني').fill(OWNER.email); await p.getByLabel('كلمة المرور').fill(OWNER.password);
    await btn('إنشاء الحساب').click();
  } else { await p.getByLabel('البريد الإلكتروني').fill(OWNER.email); await p.getByLabel('كلمة المرور').fill(OWNER.password); await btn('دخول').click(); await p.waitForURL((u) => !u.pathname.includes('login')); await p.goto(`${ORIGIN}/start`); }
  await p.getByRole('heading', { name: 'ابدأ التداول' }).waitFor(); await shot('02-start');
  await btn('أنشئ المحفظة').click();
  await btn('حفظ ومتابعة').click();                                   // profile
  await p.getByRole('heading', { name: 'السوق والأصل' }).waitFor(); await shot('03-market');
  await p.getByRole('textbox').first().fill('AAPL'); await p.waitForTimeout(700);
  await p.getByRole('button', { name: /AAPL/ }).first().click();
  await btn('اختبر الاتصال والسعر').click(); await p.waitForTimeout(1200); await shot('04-connection');
  if (await btn('متابعة').isVisible()) await btn('متابعة').click();
  await btn('اعتمدت هذه الحدود، تابع').waitFor(); await shot('05-risk'); await btn('اعتمدت هذه الحدود، تابع').click();
  for (const [side, n] of [['شراء', '06-buy'], ['بيع', '07-sell']]) {
    await p.getByRole('heading', { name: `تجربة ال${side}` }).waitFor(); await p.waitForTimeout(2000); await shot(n);
    await p.locator('main').getByRole('button', { name: new RegExp(`^${side} .*AAPL`) }).click(); await p.getByRole('dialog').waitFor(); await shot(`${n}-confirm`);
    await btn('أرسل الأمر').click();
    await p.getByText(side === 'شراء' ? 'نُفّذ الشراء' : 'نُفّذ البيع').waitFor({ timeout: 25_000 }); await p.waitForTimeout(1200); await shot(`${n}-done`);
    await btn('الخطوة التالية').click();
  }
  await btn('اطلعت على التقرير').click(); await p.getByText('أكملت المسار التجريبي').waitFor(); await shot('08-report');
  assert.deepEqual(errors, []); console.log('first trade: ok');
} catch (e) { await p.screenshot({ path: `${SHOTS ?? '/tmp'}/fail.png` }); console.log(p.url(), errors, e.message.slice(0, 600)); process.exitCode = 1; }
await ctx.storageState({ path: process.env.STATE ?? '/dev/null' }).catch(() => {});
await b.close();
