// Change a working order, a detailed backtest, product terms and database maintenance.
import assert from 'node:assert/strict';
import { run, shot, ORIGIN } from './lib.mjs';
// An option has no price source, and the page says so.
await run('changes', { expect: [/409.*\/bars\?/] }, async ({ page: p }) => {
  const btn = (n) => p.getByRole('button', { name: n, exact: true }), dlg = p.getByRole('dialog'), main = p.locator('main');
  const api = (u) => p.evaluate((x) => fetch(`/api/${x}`).then((r) => r.json()), u);
  await p.goto(`${ORIGIN}/`);
  const aapl = (await api('instruments?q=AAPL&mic=XNAS')).find((i) => i.symbol === 'AAPL');
  const price = (await api(`instruments/${aapl.id}/bars?tf=1m&count=10`)).bars.at(-1).close * 1, lim = (f) => (Math.floor(price * f * 100) / 100).toFixed(2);
  await p.goto(`${ORIGIN}/trade?i=${aapl.id}`);
  await main.getByLabel('نوع الأمر').selectOption('LIMIT'); await main.getByLabel('الكمية').fill('10'); await main.getByLabel('السعر المحدد').fill(lim(0.8)); await p.waitForTimeout(1500);
  await main.getByRole('button', { name: /^شراء .*AAPL/ }).last().click(); await btn('أرسل الأمر').click();
  await dlg.getByRole('button', { name: 'تعديل', exact: true }).click(); await dlg.last().getByLabel('الكمية الكلية').fill('4'); await dlg.last().getByLabel('السعر المحدد').fill(lim(0.85)); await shot(p, '20-change');
  await btn('ألغِ القديم وأرسل الجديد').click();
  let next; for (let i = 0; i < 40 && !next; i++) { await p.waitForTimeout(500); next = (await api('orders?take=5')).find((o) => o.replacesId && o.status === 'ACCEPTED'); }
  assert.equal(Number(next.qty), 4); assert.equal(Number(next.limitPrice), Number(lim(0.85)));
  assert.equal((await api(`orders/${next.replacesId}`)).status, 'CANCELED'); await shot(p, '21-changed');

  await p.goto(`${ORIGIN}/strategies`); await p.getByRole('tab', { name: 'الاختبار التاريخي' }).click();
  const box = main.getByPlaceholder(/الرمز/).first(); await box.fill('AAPL'); await p.waitForTimeout(700); await main.getByRole('button', { name: /AAPL/ }).first().click();
  await main.getByText('التكاليف والمؤشر والصرف والبحث عن القيم').click(); await main.getByLabel('العمولة %').fill('0.2'); await main.getByLabel('عملة النتيجة').fill('EUR'); await main.getByLabel('ابحث عن أفضل قيمة لـ').selectOption({ index: 1 }); await main.getByLabel('القيم المجرّبة').fill('2, 5, 8'); await shot(p, '22-backtest-options');
  await btn('شغّل الاختبار').click(); await main.getByText('القيمة المختارة').waitFor({ timeout: 30_000 }); await main.getByRole('definition').filter({ hasText: /^EUR$/ }).waitFor(); await main.getByText('القيمة المختارة').scrollIntoViewIfNeeded(); await shot(p, '23-backtest-result');

  const opt = (await api('instruments?type=OPTION'))[0]; await p.goto(`${ORIGIN}/markets?i=${opt.id}`); await main.getByText('أقصى خسارة للمشتري').waitFor(); await main.getByText('خصائص المنتج ومخاطره').scrollIntoViewIfNeeded(); await shot(p, '24-option');
  await p.goto(`${ORIGIN}/system`); await p.getByRole('tab', { name: 'قاعدة البيانات' }).click(); await main.getByRole('button', { name: 'شغّل' }).nth(1).click(); await p.getByText(/اكتملت خلال/).waitFor(); await shot(p, '25-maintenance');
});
