/* بيانات تجريبية: 16 شقة وملحقان. الأسماء والأسعار والمساحات ليست حقيقية.
   node db/seed.mjs         ← أوامر SQL لقاعدة D1
   node db/seed.mjs --json  ← المستندات نفسها بصيغة JSON */
const kinds = [[186, 5, 4, 'أمامية وجانبية'], [128, 3, 2, 'أمامية'], [142, 4, 3, 'أمامية'], [164, 4, 3, 'أمامية وركنية']];
const state = { 101: 'sold', 102: 'sold', 104: 'reserved', 201: 'sold', 203: 'reserved', 302: 'sold', 304: 'reserved', 401: 'reserved' };
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const docs = [{ col: 'settings', id: 'main', data: { currency: 'ر.س', phone: '', whatsapp: '', email: '', address: '', demo: true, hidePrices: false } }];
const add = (no, floor, [area, rooms, baths, facing], rate, note = '') => docs.push({ col: 'units', id: no, data: { no, floor, area, rooms, baths, facing, price: Math.round(area * rate / 1000) * 1000, status: state[no] || 'available', note } });
for (let f = 1; f <= 4; f++) kinds.forEach((k, i) => add(`${f}0${i + 1}`, f, k, 5000 + f * 150));
add('501', 5, [210, 4, 4, 'أمامية'], 6100, 'ملحق بسطح خاص.'); add('502', 5, [195, 4, 3, 'أمامية'], 6100, 'ملحق بسطح خاص.');
const price = no => docs.find(d => d.id === no).data.price;
[['101', 'عميل تجريبي 1', 1, -40], ['102', 'عميل تجريبي 2', .6, -31], ['201', 'عميل تجريبي 3', .5, -22], ['302', 'عميل تجريبي 4', 1, -12], ['104', 'عميل تجريبي 5', .1, -6, 8], ['203', 'عميل تجريبي 6', .1, -15, -1], ['304', 'عميل تجريبي 7', .05, -3, 11], ['401', 'عميل تجريبي 8', .1, -1, 13]]
  .forEach(([id, name, p, d, u], i) => docs.push({ col: 'deals', id, data: { name, phone: `055555010${i + 1}`, price: price(id), paid: Math.round(price(id) * p), date: day(d), until: u === undefined ? '' : day(u), note: '' } }));
[['l1', 'زائر تجريبي 1', '103', 'أفضّل الزيارة بعد العصر', -.1], ['l2', 'زائر تجريبي 2', '501', '', -1.2]].forEach(([id, name, unit, note, d], i) => docs.push({ col: 'leads', id, data: { name, phone: `055555020${i + 1}`, unit, note, status: 'new', at: new Date(Date.now() + d * 864e5).toISOString() } }));
if (process.argv.includes('--json')) console.log(JSON.stringify(docs));
else for (const d of docs) console.log(`INSERT OR REPLACE INTO docs (col,id,data,at) VALUES ('${d.col}','${d.id}','${JSON.stringify(d.data).replace(/'/g, "''")}',${Date.parse(d.data.at || '') || Date.now()});`);
