// Writes docs/erd.md from the Prisma schema, so the picture cannot drift from the database.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url), s = readFileSync(new URL('apps/api/prisma/schema.prisma', root), 'utf8');
const models = [...s.matchAll(/^model (\w+) \{\n([\s\S]*?)^\}/gm)].map(([, name, body]) => ({ name, fields: body.split('\n').map((l) => l.replace(/\/\/.*/, '').trim()).filter((l) => /^\w/.test(l)).map((l) => { const [n, t] = l.split(/\s+/); return { n, t, attr: l }; }) }));
const names = new Set(models.map((m) => m.name)), G = [
  ['الهوية والصلاحيات', 'User Session TrustedDevice LoginEvent RecoveryCode WebAuthnCredential Invite Role RoleGrant ServiceIdentity Secret'],
  ['الوسطاء والحسابات والأسواق', 'BrokerProfile BrokerConnection Account Portfolio Exchange Instrument BrokerInstrument DataSource Quote Bar NewsItem Watchlist PriceAlert FxRate CorporateAction'],
  ['الأوامر والدفاتر والمخاطر', 'Account Instrument Order OrderEvent Execution RiskReservation RiskLimits Position CashBalance LedgerEntry EquitySnapshot Reconciliation Mandate Halt OperatingMode'],
  ['الاستراتيجيات والوكلاء', 'Strategy StrategyVersion Backtest Signal Mandate Agent AgentRun AiProvider AiUsage'],
];
const used = new Set(G.flatMap(([, l]) => l.split(' '))), rest = models.map((m) => m.name).filter((n) => !used.has(n));
const draw = (list) => { const set = new Set(list), ms = models.filter((m) => set.has(m.name)), out = ['erDiagram'];
  for (const m of ms) for (const f of m.fields) { const t = f.t.replace(/[?[\]]/g, ''); if (names.has(t) && set.has(t) && /@relation\(.*fields/.test(f.attr)) out.push(`  ${t} ||--o{ ${m.name} : "${f.n}"`); }
  for (const m of ms) { out.push(`  ${m.name} {`); for (const f of m.fields) { const t = f.t.replace(/[?[\]]/g, ''); if (names.has(t)) continue; out.push(`    ${t}${f.t.endsWith('[]') ? '_list' : ''} ${f.n}${/@id/.test(f.attr) ? ' PK' : /@unique/.test(f.attr) ? ' UK' : ''}`); } out.push('  }'); }
  return ['```mermaid', ...out, '```'].join('\n'); };
writeFileSync(new URL('docs/erd.md', root), `# مخطط قاعدة البيانات\n\nيُولَّد هذا الملف من \`apps/api/prisma/schema.prisma\` بالأمر \`node scripts/erd.mjs\`. عدد الجداول: ${models.length}. الجهة الوحيدة المسؤولة عن الترحيلات هي \`apps/api/prisma/migrations\`.\n\n${[...G, ['التشغيل والسجلات', rest.join(' ')]].map(([t, l]) => `## ${t}\n\n${draw(l.split(' ').filter((n) => names.has(n)))}`).join('\n\n')}\n`);
console.log(models.length, 'tables; other:', rest.join(' '), '; unknown:', [...used].filter((n) => !names.has(n)).join(' '));
