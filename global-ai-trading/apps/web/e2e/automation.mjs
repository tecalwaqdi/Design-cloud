// Test, approve, grant, withdraw, stop and resume, all through the interface.
import { run, shot, ORIGIN } from './lib.mjs';
await run('automation', { expect: [/409.*\/release$/] }, async ({ page: p }) => {
  const btn = (n) => p.getByRole('button', { name: n, exact: true }), dlg = p.getByRole('dialog');
  await p.goto(`${ORIGIN}/strategies`); await p.getByRole('tab', { name: 'الاختبار التاريخي' }).click();
  const box = p.locator('main').getByPlaceholder(/ابحث|الرمز|اسم/).first(); await box.fill('AAPL'); await p.waitForTimeout(700); await p.locator('main').getByRole('button', { name: /AAPL/ }).first().click();
  await btn('شغّل الاختبار').click(); await p.getByText('خارج العينة مقابل المؤشر').waitFor({ timeout: 30_000 }); await shot(p, '10-backtest');
  await p.getByRole('tab', { name: 'القواعد' }).click(); await shot(p, '11-rules');
  await p.locator('main').getByRole('button', { name: 'اعتماد', exact: true }).click(); await dlg.getByRole('button', { name: 'اعتمد', exact: true }).click(); await p.getByText('معتمد', { exact: true }).first().waitFor();
  await p.goto(`${ORIGIN}/mandates`); await p.getByRole('tab', { name: 'أوضاع التشغيل' }).click(); await p.getByLabel('الوضع').last().selectOption('AUTO'); await btn('طبّق').click(); await p.getByRole('row', { name: /تنفيذ آلي/ }).waitFor(); await shot(p, '12-modes');
  await p.getByRole('tab', { name: 'التفويضات' }).click(); await btn('منح تفويض').click();
  await dlg.getByLabel('إصدار الاستراتيجية المعتمد').selectOption({ index: 1 });
  await dlg.getByPlaceholder(/ابحث|الرمز|اسم/).first().fill('AAPL'); await p.waitForTimeout(700); await dlg.getByRole('button', { name: /AAPL/ }).first().click();
  await dlg.getByRole('checkbox', { name: /أفوّض/ }).click(); await shot(p, '13-grant'); await btn('امنح التفويض').click();
  await btn('سحب التفويض').first().waitFor(); await p.waitForTimeout(600); await shot(p, '14-mandate');
  await btn('سحب التفويض').first().click(); await shot(p, '15-revoke'); await btn('اسحب الآن').click(); await p.getByText('مسحوب').first().waitFor();
  await p.locator('header').getByRole('button', { name: /إيقاف/ }).first().click(); await p.waitForTimeout(500); await shot(p, '16-stop');
  const sure = dlg.getByRole('button', { name: /أوقف/ }); if (await sure.count()) await sure.first().click();
  await p.goto(`${ORIGIN}/halt`); await btn('استئناف').waitFor(); await shot(p, '17-halted');
  await btn('استئناف').click(); await btn('طابق واستأنف').click(); await p.getByText('لا يوجد إيقاف.').waitFor(); await shot(p, '18-resumed');
});
