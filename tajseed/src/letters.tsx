/** المخارج على تقسيم ابن الجزري. pose يحدد وضع اللسان والشفتين في الرسم */
export type Zone = 'jawf' | 'throat' | 'tongue' | 'lips'
export const ZONES: Record<Zone, string> = { jawf: 'الجوف', throat: 'الحلق', tongue: 'اللسان', lips: 'الشفتان' }
type P = { zone: Zone; place: string; look: string; b?: [number, number]; m?: [number, number]; t?: [number, number]; lip?: 'closed' | 'round' | 'teeth'; dot: [number, number]; nose?: boolean }
const teethRoot: P = { zone: 'tongue', place: 'طرف اللسان مع أصول الثنايا العليا', look: 'يلمس طرف اللسان منبت الأسنان العليا من الداخل.', m: [140, 176], t: [90, 160], dot: [90, 158] }
const teethEdge: P = { zone: 'tongue', place: 'طرف اللسان مع أطراف الثنايا العليا', look: 'يظهر طرف اللسان قليلًا عند حافة الأسنان العليا.', m: [138, 182], t: [74, 177], dot: [77, 174] }
const whistle: P = { zone: 'tongue', place: 'طرف اللسان فويق الثنايا السفلى', look: 'الأسنان متقاربة، وطرف اللسان خلف الأسنان السفلى.', m: [138, 172], t: [90, 184], dot: [90, 181] }
const middle: P = { zone: 'tongue', place: 'وسط اللسان مع ما يحاذيه من الحنك الأعلى', look: 'يرتفع وسط اللسان نحو سقف الفم.', m: [146, 145], t: [98, 186], dot: [146, 142] }
const throat = (y: number, place: string): P => ({ zone: 'throat', place, look: 'الفم مفتوح، والعمل داخل الحلق.', dot: [205, y] })
const POS: Record<string, P> = {
  'ا': { zone: 'jawf', place: 'الجوف: الخلاء داخل الفم والحلق', look: 'الفم مفتوح، ولا يلمس اللسان شيئًا. هذا مخرج الألف المدية.', dot: [140, 165] },
  'ء': throat(278, 'أقصى الحلق، مما يلي الصدر'), 'ه': throat(278, 'أقصى الحلق، مما يلي الصدر'),
  'ع': throat(238, 'وسط الحلق'), 'ح': throat(238, 'وسط الحلق'), 'غ': throat(200, 'أدنى الحلق، مما يلي الفم'), 'خ': throat(200, 'أدنى الحلق، مما يلي الفم'),
  'ق': { zone: 'tongue', place: 'أقصى اللسان مع ما فوقه من الحنك الأعلى', look: 'يرتفع آخر اللسان إلى أبعد نقطة في سقف الفم.', b: [202, 160], m: [150, 186], t: [98, 192], dot: [202, 158] },
  'ك': { zone: 'tongue', place: 'أقصى اللسان مع الحنك الأعلى، أقرب إلى الفم من القاف', look: 'يرتفع آخر اللسان، ويلمس نقطة قبل موضع القاف.', b: [182, 147], m: [146, 180], t: [98, 192], dot: [182, 145] },
  'ج': middle, 'ش': { ...middle, m: [146, 150] }, 'ي': { ...middle, m: [146, 150] },
  'ض': { zone: 'tongue', place: 'إحدى حافتي اللسان مع ما يليها من الأضراس العليا', look: 'تضغط حافة اللسان الجانبية على الأضراس العليا.', m: [146, 156], t: [98, 176], dot: [142, 156] },
  'ل': { zone: 'tongue', place: 'أدنى حافة اللسان إلى منتهاها مع لثة الأسنان العليا', look: 'يلمس طرف اللسان وحافته اللثة خلف الأسنان العليا.', m: [142, 180], t: [97, 152], dot: [97, 150] },
  'ن': { zone: 'tongue', place: 'طرف اللسان مع لثة الثنايا العليا، تحت مخرج اللام', look: 'يلمس طرف اللسان اللثة، ويخرج الهواء من الأنف.', m: [142, 180], t: [94, 155], dot: [94, 153], nose: true },
  'ر': { zone: 'tongue', place: 'طرف اللسان مع لثة الثنايا العليا، أدخل إلى ظهر اللسان', look: 'يرتفع طرف اللسان إلى اللثة ويهتز اهتزازًا خفيفًا.', m: [142, 178], t: [104, 148], dot: [104, 146] },
  'ط': teethRoot, 'د': teethRoot, 'ت': teethRoot, 'ظ': teethEdge, 'ذ': teethEdge, 'ث': teethEdge, 'ص': whistle, 'س': whistle, 'ز': whistle,
  'ف': { zone: 'lips', place: 'بطن الشفة السفلى مع أطراف الثنايا العليا', look: 'تلمس الأسنان العليا الشفة السفلى.', lip: 'teeth', dot: [74, 177] },
  'ب': { zone: 'lips', place: 'الشفتان بانطباقهما', look: 'تنطبق الشفتان ثم تنفتحان.', lip: 'closed', dot: [60, 172] },
  'م': { zone: 'lips', place: 'الشفتان بانطباقهما', look: 'تنطبق الشفتان، ويخرج الهواء من الأنف.', lip: 'closed', dot: [60, 172], nose: true },
  'و': { zone: 'lips', place: 'الشفتان بانضمامهما مع بقاء فرجة', look: 'تستدير الشفتان وتبقى بينهما فتحة صغيرة.', lip: 'round', dot: [50, 174] },
}
const HAMS = 'فحثهشخصسكت'
export const letterInfo = (l: string) => ({ ...POS[l], sifa: l === 'ا' ? '' : HAMS.includes(l) ? 'همس: يجري معه النفَس' : 'جهر: ينحبس معه النفَس' })

export function Mouth({ letter }: { letter: string }) {
  const p = POS[letter], [bx, by] = p.b ?? [188, 186], [mx, my] = p.m ?? [142, 186], [tx, ty] = p.t ?? [94, 192], c = `var(--${p.zone})`
  const tongue = `M190 268 C${bx + 12} ${by + 50} ${bx + 14} ${by + 10} ${bx} ${by} C${bx - 14} ${by - 8} ${mx + 18} ${my} ${mx} ${my} C${mx - 18} ${my} ${tx + 22} ${ty - 1} ${tx} ${ty} C${tx - 7} ${ty + 2} ${tx - 5} ${ty + 12} ${tx + 6} ${ty + 13} C${tx + 30} 215 142 226 152 268Z`
  const lips = { closed: [60, 164, 60, 181], round: [52, 159, 52, 190], teeth: [60, 160, 70, 186], open: [60, 157, 62, 199] }[p.lip ?? 'open']
  return <svg className="mouth" viewBox="24 84 236 224" role="img" aria-label={`مقطع جانبي للفم عند نطق ${letter}: ${p.place}`}>
    <path d="M150 48C104 50 82 78 78 104L46 130C40 138 50 144 62 143L62 206C58 214 60 222 60 230C64 248 96 254 128 256L146 308H262C258 270 290 240 292 170C294 90 230 44 150 48Z" fill="#F0C9A8" stroke="#7B4A2D" strokeWidth="2.5" />
    <path d="M70 134C100 110 168 106 206 124C222 134 232 150 232 172L230 308H184C184 284 178 262 160 244C128 234 92 228 82 206L62 200V158L82 160C88 148 112 140 150 140C180 140 200 148 212 168C214 152 208 142 200 138C168 124 120 126 84 142Z" fill="#7A2E3A" />
    {p.zone === 'jawf' && <path d="M88 166C112 146 196 142 210 180L222 300H192C190 262 176 214 92 196Z" fill={c} opacity=".75" />}
    <path d={tongue} fill="#E98A93" stroke="#8E3241" strokeWidth="2.5" />
    <path d="M74 157h12l-3 19h-6z M77 206h11l-2-17h-6z" fill="#fff" stroke="#6B6B6B" strokeWidth="1.5" />
    <ellipse cx={lips[0]} cy={lips[1]} rx="13" ry="8.5" fill="#C9626B" stroke="#7E2C38" strokeWidth="2" /><ellipse cx={lips[2]} cy={lips[3]} rx="13" ry="9" fill="#C9626B" stroke="#7E2C38" strokeWidth="2" />
    {p.nose && <path d="M214 160C206 122 128 112 60 138" fill="none" stroke="#1F5FBF" strokeWidth="4" strokeDasharray="8 6" strokeLinecap="round" />}
    {p.zone === 'lips' && <ellipse cx={p.dot[0]} cy={p.dot[1]} rx="24" ry="30" fill="none" stroke={c} strokeWidth="4.5" />}{(p.zone === 'throat' || p.zone === 'tongue') && <g><circle cx={p.dot[0]} cy={p.dot[1]} r="15" fill="none" stroke="#fff" strokeWidth="8" /><circle cx={p.dot[0]} cy={p.dot[1]} r="15" fill="none" stroke={c} strokeWidth="4.500" /><circle cx={p.dot[0]} cy={p.dot[1]} r="4.500" fill={c} stroke="#fff" /></g>}
  </svg>
}
