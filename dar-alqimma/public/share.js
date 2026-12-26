/* What a customer sees for one apartment. Used by the Worker (/s/<token>) and by the in-app preview. */
export const ST = { available: 'متاحة', reserved: 'محجوزة', sold: 'مباعة', rented: 'مؤجرة' };
export const st = u => ST[u?.status] ? u.status : 'available';
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const num = n => Number(n || 0).toLocaleString('en-US');
const ORD = ['الأرضي', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
export const floorName = (f, b) => b?.roof && +f === +b.floors ? 'الملحق' : 'الدور ' + (ORD[f] ?? f);
const plural = (n, one, two, few, many) => n == 1 ? one : n == 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
export const flats = n => plural(+n || 0, 'شقة واحدة', 'شقتان', 'شقق', 'شقة');
export const rooms = n => plural(+n || 0, 'غرفة', 'غرفتان', 'غرف', 'غرفة');
export const baths = n => plural(+n || 0, 'حمّام', 'حمّامان', 'حمّامات', 'حمّامًا');
export const unitTitle = (u, b) => `شقة ${u.no}، ${b?.name || ''}`;

/* Only the fields a customer may see. Client, payments and internal notes never enter here. */
export function publicUnit({ unit: u, building: b, settings: c, showPrice, url }) {
  const s = st(u);
  return {
    title: unitTitle(u, b), no: u.no, building: b?.name || '', address: b?.address || '', floor: floorName(u.floor, b),
    area: u.area, rooms: u.rooms, baths: u.baths, facing: u.facing || '', note: u.note || '', status: s,
    price: showPrice && u.price && (s === 'available' || s === 'reserved') ? `${num(u.price)} ${c.currency || 'ر.س'}` : '',
    photos: [...(u.photos || []), ...(b?.photos || [])].map(url),
    company: c.company || 'دار القمة', whatsapp: String(c.whatsapp || '').replace(/\D/g, ''), phone: c.phone || ''
  };
}
export function shareView(d) {
  const ask = encodeURIComponent(`السلام عليكم، أرغب في معلومات أكثر عن ${d.title}`);
  const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  return `<article class="sv">
    <div class="sv-pics"><div class="sv-roll" tabindex="0" aria-label="صور الشقة">${d.photos.map((p, i) => `<img src="${esc(p)}" alt="${esc(d.title)}، صورة ${i + 1}"${i > 1 ? ' loading="lazy"' : ''}>`).join('')}</div>
      ${d.photos.length > 1 ? `<div class="sv-nav"><button type="button" data-go="-1" aria-label="الصورة السابقة">‹</button><span data-at>1 / ${d.photos.length}</span><button type="button" data-go="1" aria-label="الصورة التالية">›</button></div>` : ''}</div>
    <div class="sv-info">
      <p class="sv-co">${esc(d.company)}</p>
      <h1>شقة ${esc(d.no)}</h1><p class="sv-sub">${esc([d.building, d.address].filter(Boolean).join('، '))}</p>
      <p class="sv-line"><span class="tag" data-s="${d.status}">${ST[d.status]}</span>${d.price ? `<strong>${esc(d.price)}</strong>` : ''}</p>
      <dl>${row('الدور', d.floor.replace('الدور ', ''))}${row('المساحة', d.area ? num(d.area) + ' م²' : '')}${row('الغرف', d.rooms)}${row('الحمّامات', d.baths)}${row('الاتجاه', d.facing)}</dl>
      ${d.note ? `<p class="sv-note">${esc(d.note)}</p>` : ''}
      <div class="sv-act">${d.whatsapp ? `<a class="btn wa" href="https://wa.me/${d.whatsapp}?text=${ask}" target="_blank" rel="noopener">تواصل عبر واتساب</a>` : ''}${d.phone ? `<a class="btn quiet" href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}">اتصال <bdi dir="ltr">${esc(d.phone)}</bdi></a>` : ''}</div>
    </div></article>`;
}
export function shareInit(root) {
  const roll = root.querySelector('.sv-roll'), at = root.querySelector('[data-at]'); if (!roll || !at) return;
  const n = roll.children.length, now = () => Math.round(Math.abs(roll.scrollLeft) / roll.clientWidth);
  const go = i => roll.scrollTo({ left: -Math.max(0, Math.min(n - 1, i)) * roll.clientWidth, behavior: 'smooth' });
  roll.addEventListener('scroll', () => { at.textContent = `${now() + 1} / ${n}`; }, { passive: true });
  roll.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); go(now() + d); } });
  root.querySelector('.sv-nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(now() + +b.dataset.go); });
}
