// A passkey from a virtual device: add it, sign out, sign in without a password.
import assert from 'node:assert/strict';
import { run, shot, ORIGIN } from './lib.mjs';
await run('passkey', { expect: [/401/] }, async ({ page: p, ctx }) => {
  const c = await ctx.newCDPSession(p); await c.send('WebAuthn.enable');
  await c.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await p.goto(`${ORIGIN}/security`); await p.getByRole('button', { name: 'إضافة', exact: true }).click(); await p.waitForTimeout(800);
  const pw = p.getByRole('dialog').getByLabel(/كلمة المرور/); if (await pw.count()) { await pw.fill('Demo-owner-2027x'); await pw.press('Enter'); }
  await p.waitForFunction(async () => (await fetch('/api/me/access').then((r) => r.json())) && document.body.innerText.length > 0); await p.waitForTimeout(1500); await shot(p, '35-passkey');
  await p.request.post(`${ORIGIN}/api/auth/logout`, { headers: { 'x-gat-csrf': '1', origin: ORIGIN } });
  await p.goto(`${ORIGIN}/login`); await p.getByRole('button', { name: /مفتاح/ }).click(); await p.waitForURL((u) => !u.pathname.includes('login'));
  assert.equal((await p.request.get(`${ORIGIN}/api/dashboard`)).status(), 200);
});
