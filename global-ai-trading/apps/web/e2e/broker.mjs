// Saves a made-up paper key and creates a connection. The key is false on purpose and no outside service is called.
import { run, shot, ORIGIN } from './lib.mjs';
await run('broker', {}, async ({ page: p }) => {
  const btn = (n) => p.getByRole('button', { name: n, exact: true }), dlg = p.getByRole('dialog').last();
  await p.goto(`${ORIGIN}/vault`); await btn('إضافة مفتاح').first().click(); await dlg.waitFor(); await shot(p, '30-key');
  const h = { 'x-gat-csrf': '1', origin: ORIGIN }, r = await p.request.post(`${ORIGIN}/api/secrets`, { headers: h, data: { name: 'Alpaca Paper', kind: 'BROKER_TRADE', env: 'PAPER', values: { keyId: 'PKEXAMPLE000000000', secretKey: 'example-not-a-real-key-000000000000' }, allowedServices: ['executor'], canWithdraw: false } });
  if (r.status() >= 300) console.log(r.status(), await r.text());
  await p.goto(`${ORIGIN}/vault`); await p.waitForTimeout(500); await shot(p, '31-vault');
  await p.goto(`${ORIGIN}/brokers`); await p.getByRole('tab', { name: 'الربط' }).click(); await btn('ربط جديد').click();
  await dlg.getByLabel('الوسيط').selectOption('ALPACA'); await dlg.getByLabel('اسم الربط').fill('حسابي التجريبي'); await dlg.getByLabel('مفتاح التداول').selectOption({ label: 'Alpaca Paper' }); await shot(p, '32-connection');
  await btn('أنشئ الربط').click(); await p.getByText('حسابي التجريبي').first().waitFor(); await p.waitForTimeout(500); await shot(p, '33-connected');
  await p.goto(`${ORIGIN}/security`); await btn('تفعيل').first().click(); await p.waitForTimeout(800); await shot(p, '34-second-factor');
});
