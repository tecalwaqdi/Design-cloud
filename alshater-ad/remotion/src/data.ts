// Ad-time cue points (seconds). VO take A word timings (ElevenLabs Scribe alignment):
// VO part 1 (0–6.45 s of the take) is placed at +0.30 s, part 2 (6.45 s → end) at +0.85 s (a beat of silence before «لا…»).
// v2: «مكتب مرخّص … وتصاريح السلامة» was re-recorded (vo_fix.mp3, take B) with corrected pronunciation of
// «سِجِلَّاتِك التِّجَارِيَّة» and «إِحْدَى عَشْرَةَ سَنَة». It needs one music bar (2.0025 s) more room, so everything
// after it moves by SHIFT. Cues inside the fixed window come from vo_fix word timings (placed at FIX1 / FIX2).
export const SHIFT = 2.0025;
export const FIX1 = 11.29; // vo_fix 0.00–4.10 («مكتب مرخّص، بخبرة أكثر من إحدى عشرة سنة.»)
export const FIX2 = 15.79; // vo_fix 4.16–8.75 («نخلّص لك سجلاتك التجارية، ورخص البلدية، وتصاريح السلامة.»)
const a = (vo: number) => +(vo + (vo < 6.45 ? 0.3 : vo < 17.9 ? 0.85 : 0.85 + SHIFT)).toFixed(2);
const f1 = (t: number) => +(FIX1 + t).toFixed(2);
const f2 = (t: number) => +(FIX2 + t - 4.16).toFixed(2);
/** shift a hard-coded ad time that lies after the fixed window */
export const L = (t: number) => +(t + SHIFT).toFixed(3);
export const T = {
  sijil: a(0.08), baladiya: a(1.12), difa: a(2.08), zakat: a(2.96),
  kull: a(4.297), mishwar: a(5.12),
  la: a(6.64), khalliha: a(7.28), shater: a(7.84),
  name: a(8.768), licensed: f1(0.16), experience: f1(1.36), elevenEnd: f1(3.64),
  nukhallis: f2(4.227), svcSijil: f2(4.8), svcBaladiya: f2(6.32), svcSalama: f2(7.52),
  zatca: a(17.92), taxNo: a(20.0),
  binaa: a(21.76), mukhattat: a(23.68),
  nadhafa: a(25.92), hasharat: a(27.04), ijar: a(28.4),
  arbaeen: a(29.68), nurajiha: a(31.76), diqqa: a(32.96), sura: a(33.76), wudooh: a(34.56),
  shiarna: a(35.28), najahkum: a(36.48), najahLana: a(37.36),
  tawasal: a(38.67), name2: a(39.68), jeddah: a(41.52),
  finalHit: 48.72 + SHIFT, // music resolve (music_a 48.33 s placed at +0.39 s + SHIFT)
};
// Contact data from https://alshater.sa/contact/ (fetched 2026-11-25). Update here, then re-render.
export const CONTACT = {
  customer: '0558874875', // الإدارة العامة (shown last on the card, per client)
  branches: [
    { name: 'المركز الرئيسي', addr: 'جدة، حي البوادي شارع الخطيب التبريزي', phones: ['0534445343', '0559090438'] },
    { name: 'فرع مشرفة', addr: 'جدة، حي مشرفة طريق المدينة مركز الشعلة الدور الثاني', phones: ['0530040696', '0534978419'] },
  ],
  // department lines (client, Dec 2026) — used on the new-departments launch video card
  departments: [
    { name: 'التقنية والتطوير البرمجي', phones: ['0533646402'] },
    { name: 'التسويق الرقمي', phones: ['0537373572'] },
  ],
  hours: 'من الأحد إلى الخميس، من 10 ص إلى 10 م',
  web: 'alshater.sa',
  social: '@alshater.jeddah', // Instagram + TikTok (X is @alshater_jeddah)
  email: 'alshater.jeddah@gmail.com',
  phones: ['0558874875', '0534445343'], // short list for compact layouts (customer service + head office)
};
