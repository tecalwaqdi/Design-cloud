import type { ReactNode } from "react";

/* رسومات هندسية مجسمة لقطع الغيار — SVG خفيف قابل للتكبير */

const S = "#56627a"; // لون الحواف
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

function gearPath(cx: number, cy: number, ro: number, ri: number, teeth: number) {
  const step = 360 / teeth;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const p = [
      polar(cx, cy, ri, a - step * 0.5),
      polar(cx, cy, ri, a - step * 0.28),
      polar(cx, cy, ro, a - step * 0.16),
      polar(cx, cy, ro, a + step * 0.16),
      polar(cx, cy, ri, a + step * 0.28),
    ];
    d += `${i === 0 ? "M" : "L"}${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)} ` + p.slice(1).map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + " ";
  }
  return d + "Z";
}

const Bolt = ({ x, y, r = 4 }: { x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="url(#w-steel-d)" />
    <circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.4} fill="#fff" opacity="0.5" />
  </g>
);

const BrakeDisc = () => (
  <g>
    <circle cx="100" cy="96" r="72" fill="#6f7c93" />
    <circle cx="100" cy="93" r="72" fill="url(#w-disc)" />
    {range(4).map((i) => (
      <circle key={i} cx="100" cy="93" r={66 - i * 5} fill="none" stroke="#fff" strokeOpacity={0.25 - i * 0.04} />
    ))}
    {range(24).map((i) => {
      const [x, y] = polar(100, 93, 52, i * 15);
      return <circle key={i} cx={x} cy={y} r="3" fill="#56627a" />;
    })}
    {range(6).map((i) => {
      const [x1, y1] = polar(100, 93, 40, i * 60 + 10);
      const [x2, y2] = polar(100, 93, 64, i * 60 + 32);
      return <path key={i} d={`M${x1} ${y1} Q${polar(100, 93, 54, i * 60 + 14).join(" ")} ${x2} ${y2}`} stroke="#6f7c93" strokeWidth="2.5" fill="none" strokeLinecap="round" />;
    })}
    <circle cx="100" cy="93" r="34" fill="url(#w-steel-d)" />
    <circle cx="100" cy="93" r="30" fill="url(#w-steel)" />
    {range(5).map((i) => {
      const [x, y] = polar(100, 93, 20, i * 72 - 90);
      return <circle key={i} cx={x} cy={y} r="4.2" fill="#2a3344" />;
    })}
    <circle cx="100" cy="93" r="11" fill="#1b2433" />
    <g transform="rotate(-28 100 93)">
      <rect x="150" y="52" width="34" height="82" rx="15" fill="url(#w-gold-h)" />
      <rect x="156" y="64" width="7" height="58" rx="3.5" fill="#fff" opacity="0.45" />
      <circle cx="167" cy="62" r="3.5" fill="#7a4a07" />
      <circle cx="167" cy="124" r="3.5" fill="#7a4a07" />
    </g>
  </g>
);

const BrakePads = () => (
  <g>
    {[0, 1].map((k) => (
      <g key={k} transform={`translate(${k * 14} ${k * 28 - 8})`}>
        <path d="M30 108 Q100 46 170 108 L160 126 Q100 76 40 126 Z" fill="url(#w-steel)" stroke={S} strokeWidth="1" />
        <path d="M44 112 Q100 66 156 112 L150 122 Q100 82 50 122 Z" fill="url(#w-dark)" />
        <path d="M100 76 L100 96" stroke="#0e121a" strokeWidth="2" />
        <circle cx="34" cy="116" r="4" fill={S} />
        <circle cx="166" cy="116" r="4" fill={S} />
        <path d="M44 112 Q100 66 156 112" stroke="#fff" strokeOpacity="0.25" fill="none" />
      </g>
    ))}
  </g>
);

const Caliper = () => (
  <g>
    <path d="M38 70 Q38 40 70 38 L134 38 Q164 40 164 70 L164 128 Q164 150 140 152 L62 152 Q38 150 38 128 Z" fill="url(#w-gold)" />
    <path d="M52 58 L150 58" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
    <rect x="64" y="78" width="74" height="46" rx="14" fill="#9a5a0a" opacity="0.35" />
    <circle cx="82" cy="101" r="16" fill="url(#w-steel)" />
    <circle cx="120" cy="101" r="16" fill="url(#w-steel)" />
    <circle cx="82" cy="101" r="8" fill={S} />
    <circle cx="120" cy="101" r="8" fill={S} />
    <Bolt x={50} y={140} r={6} />
    <Bolt x={152} y={140} r={6} />
    <rect x="94" y="26" width="14" height="16" rx="3" fill="url(#w-steel-d)" />
  </g>
);

const Shock = () => (
  <g transform="rotate(-14 100 100)">
    <rect x="94" y="22" width="12" height="62" rx="3" fill="url(#w-steel-h)" />
    <rect x="80" y="14" width="40" height="12" rx="6" fill="url(#w-dark)" />
    <rect x="78" y="80" width="44" height="84" rx="10" fill="url(#w-gold-h)" />
    <rect x="78" y="100" width="44" height="18" fill="#122043" opacity="0.85" />
    <rect x="86" y="86" width="6" height="70" rx="3" fill="#fff" opacity="0.4" />
    <circle cx="100" cy="174" r="12" fill="url(#w-steel)" stroke={S} />
    <circle cx="100" cy="174" r="5" fill="#2a3344" />
  </g>
);

const Spring = () => (
  <g>
    {range(7).map((i) => (
      <path key={`b${i}`} d={`M52 ${48 + i * 17} Q100 ${36 + i * 17} 148 ${48 + i * 17}`} stroke="#9a5a0a" strokeWidth="10" fill="none" strokeLinecap="round" />
    ))}
    {range(7).map((i) => (
      <path key={`f${i}`} d={`M52 ${48 + i * 17} Q100 ${74 + i * 17} 148 ${57 + i * 17}`} stroke="url(#w-gold-h)" strokeWidth="11" fill="none" strokeLinecap="round" />
    ))}
    {range(7).map((i) => (
      <path key={`h${i}`} d={`M70 ${56 + i * 17} Q100 ${68 + i * 17} 124 ${62 + i * 17}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    ))}
  </g>
);

const ControlArm = () => (
  <g>
    <path d="M30 70 L150 98 L44 140 Q30 142 28 128 L40 110 Q50 100 40 88 Z" fill="url(#w-steel)" stroke={S} />
    <path d="M58 92 L120 102 L62 124 Z" fill={S} opacity="0.5" />
    <circle cx="36" cy="72" r="15" fill="url(#w-dark)" />
    <circle cx="36" cy="72" r="7" fill="url(#w-steel)" />
    <circle cx="40" cy="134" r="15" fill="url(#w-dark)" />
    <circle cx="40" cy="134" r="7" fill="url(#w-steel)" />
    <circle cx="152" cy="98" r="18" fill="url(#w-dark)" />
    <rect x="146" y="56" width="12" height="36" rx="5" fill="url(#w-steel-h)" />
    <rect x="142" y="50" width="20" height="10" rx="3" fill="url(#w-gold)" />
  </g>
);

const CvAxle = () => (
  <g transform="rotate(-24 100 100)">
    <rect x="44" y="94" width="112" height="12" rx="6" fill="url(#w-steel)" />
    {[0, 1].map((side) => {
      const x = side ? 150 : 12;
      const dir = side ? 1 : -1;
      return (
        <g key={side}>
          {range(4).map((i) => (
            <ellipse key={i} cx={side ? x - 8 + i * 9 : x + 38 - i * 9} cy="100" rx="6" ry={10 + i * 4} fill="url(#w-dark)" />
          ))}
          <ellipse cx={side ? x + 34 : x + 2} cy="100" rx="8" ry="25" fill="url(#w-steel-d)" />
          <rect x={side ? x + 38 : x - 18} y="92" width="20" height="16" rx="3" fill="url(#w-steel)" />
          <rect x={side ? x + 46 : x - 14} y="94" width="2" height="12" fill={S} transform={`translate(${dir * 2} 0)`} />
        </g>
      );
    })}
  </g>
);

const Battery = () => (
  <g>
    <path d="M36 72 L128 52 L170 70 L78 92 Z" fill="#2b3a5e" />
    <path d="M36 72 L78 92 L78 168 L36 148 Z" fill="url(#w-navy)" />
    <path d="M78 92 L170 70 L170 146 L78 168 Z" fill="url(#w-navy-h)" />
    <path d="M78 112 L170 90 L170 110 L78 132 Z" fill="url(#w-gold)" />
    <path d="M118 104 l-8 14 h8 l-6 14 l16 -20 h-8 l6 -12 z" fill="#fff" opacity="0.9" transform="translate(4 -6)" />
    <ellipse cx="70" cy="70" rx="9" ry="5" fill="#d32f2f" />
    <rect x="61" y="58" width="18" height="12" fill="#e53935" />
    <ellipse cx="70" cy="58" rx="9" ry="5" fill="#ff8a80" />
    <ellipse cx="134" cy="62" rx="9" ry="5" fill="#111827" />
    <rect x="125" y="50" width="18" height="12" fill="#1f2937" />
    <ellipse cx="134" cy="50" rx="9" ry="5" fill="#4b5563" />
    <path d="M36 72 L128 52 L170 70" stroke="#fff" strokeOpacity="0.3" fill="none" />
  </g>
);

const Alternator = () => (
  <g>
    <rect x="30" y="70" width="26" height="18" rx="8" fill="url(#w-steel-d)" />
    <rect x="144" y="120" width="26" height="18" rx="8" fill="url(#w-steel-d)" />
    <circle cx="100" cy="102" r="62" fill="url(#w-steel-d)" />
    <circle cx="100" cy="100" r="60" fill="url(#w-steel)" />
    {range(16).map((i) => {
      const [x1, y1] = polar(100, 100, 30, i * 22.5);
      const [x2, y2] = polar(100, 100, 54, i * 22.5);
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3b4659" strokeWidth="5" strokeLinecap="round" />;
    })}
    <circle cx="100" cy="100" r="28" fill="url(#w-dark)" />
    {range(4).map((i) => (
      <circle key={i} cx="100" cy="100" r={24 - i * 4} fill="none" stroke="#6b7689" strokeWidth="1.5" />
    ))}
    <circle cx="100" cy="100" r="7" fill="url(#w-gold)" />
  </g>
);

const Starter = () => (
  <g>
    <rect x="40" y="84" width="96" height="60" rx="14" fill="url(#w-dark)" />
    {range(5).map((i) => (
      <rect key={i} x={52 + i * 16} y="84" width="3" height="60" fill="#5b6577" opacity="0.6" />
    ))}
    <rect x="58" y="48" width="86" height="38" rx="14" fill="url(#w-steel)" stroke={S} />
    <circle cx="70" cy="58" r="5" fill="url(#w-gold)" />
    <circle cx="132" cy="58" r="5" fill="url(#w-gold)" />
    <path d="M136 92 L156 96 L156 134 L136 138 Z" fill="url(#w-steel-d)" />
    <path d={gearPath(166, 115, 18, 13, 11)} fill="url(#w-steel)" stroke={S} />
    <circle cx="166" cy="115" r="5" fill="#2a3344" />
  </g>
);

const Sensor = () => (
  <g>
    <path d="M118 112 C150 120 160 150 176 152" stroke="#1f2937" strokeWidth="7" fill="none" strokeLinecap="round" />
    <rect x="160" y="140" width="24" height="22" rx="4" fill="url(#w-gold)" />
    <rect x="68" y="70" width="50" height="58" rx="8" fill="url(#w-dark)" />
    <path d="M60 128 L76 118 L110 118 L126 128 L110 138 L76 138 Z" fill="url(#w-steel)" stroke={S} />
    <rect x="80" y="138" width="26" height="22" fill="url(#w-steel-h)" />
    {range(4).map((i) => (
      <line key={i} x1="80" y1={142 + i * 5} x2="106" y2={140 + i * 5} stroke={S} strokeWidth="1.5" />
    ))}
    <rect x="86" y="160" width="14" height="10" rx="2" fill="url(#w-steel-d)" />
    <rect x="76" y="78" width="6" height="42" rx="3" fill="#fff" opacity="0.25" />
  </g>
);

const Radiator = () => (
  <g transform="skewY(-6) translate(0 12)">
    <rect x="34" y="44" width="132" height="110" rx="4" fill="url(#w-steel)" />
    {range(30).map((i) => (
      <line key={i} x1={44 + i * 4} y1="50" x2={44 + i * 4} y2="148" stroke="#8794aa" strokeWidth="1.4" />
    ))}
    {range(8).map((i) => (
      <line key={`h${i}`} x1="40" y1={56 + i * 12.5} x2="160" y2={56 + i * 12.5} stroke="#6f7c93" strokeWidth="1" opacity="0.6" />
    ))}
    <rect x="24" y="38" width="16" height="122" rx="6" fill="url(#w-dark-h)" />
    <rect x="160" y="38" width="16" height="122" rx="6" fill="url(#w-dark-h)" />
    <rect x="8" y="58" width="22" height="12" rx="6" fill="url(#w-dark)" />
    <rect x="170" y="128" width="22" height="12" rx="6" fill="url(#w-dark)" />
    <rect x="24" y="30" width="20" height="10" rx="4" fill="url(#w-gold)" />
    <rect x="34" y="44" width="132" height="22" fill="url(#w-shine)" opacity="0.4" />
  </g>
);

const WaterPump = () => (
  <g>
    <path d="M44 96 Q44 50 92 46 L150 60 Q170 70 166 96 Q162 140 112 150 L70 148 Q44 140 44 96 Z" fill="url(#w-steel)" stroke={S} />
    {[[54, 70], [154, 74], [60, 132], [150, 128]].map(([x, y], i) => (
      <Bolt key={i} x={x} y={y} r={5} />
    ))}
    <circle cx="104" cy="98" r="34" fill="url(#w-steel-d)" />
    <circle cx="104" cy="96" r="30" fill="url(#w-dark)" />
    {range(3).map((i) => (
      <circle key={i} cx="104" cy="96" r={26 - i * 6} fill="none" stroke="#6b7689" strokeWidth="2" />
    ))}
    <circle cx="104" cy="96" r="7" fill="url(#w-gold)" />
    <rect x="150" y="104" width="34" height="14" rx="7" fill="url(#w-steel-h)" />
  </g>
);

const Thermostat = () => (
  <g>
    <ellipse cx="100" cy="128" rx="62" ry="22" fill="#9a4f1c" />
    <ellipse cx="100" cy="124" rx="62" ry="22" fill="url(#w-copper)" />
    <ellipse cx="100" cy="124" rx="36" ry="12" fill="#5a2c0e" />
    {range(6).map((i) => (
      <ellipse key={i} cx="100" cy={110 - i * 11} rx="22" ry="7" fill="none" stroke="url(#w-steel-h)" strokeWidth="4" />
    ))}
    <rect x="96" y="40" width="8" height="84" rx="4" fill="url(#w-steel-h)" />
    <path d="M70 44 Q100 22 130 44" stroke="url(#w-gold)" strokeWidth="8" fill="none" strokeLinecap="round" />
    <ellipse cx="100" cy="132" rx="16" ry="6" fill="url(#w-gold)" />
  </g>
);

const Fan = () => (
  <g>
    <circle cx="100" cy="100" r="76" fill="url(#w-dark)" />
    <circle cx="100" cy="100" r="66" fill="#0f1520" />
    {range(7).map((i) => (
      <path
        key={i}
        d="M100 100 C108 82 126 60 150 58 C154 74 140 96 104 104 Z"
        fill="url(#w-navy)"
        stroke="#5d7cb8"
        strokeWidth="1"
        transform={`rotate(${i * (360 / 7)} 100 100)`}
      />
    ))}
    <circle cx="100" cy="100" r="22" fill="url(#w-steel)" />
    <circle cx="100" cy="100" r="10" fill="url(#w-gold)" />
    <circle cx="100" cy="100" r="76" fill="none" stroke="#6b7689" strokeWidth="2" />
  </g>
);

const AcCompressor = () => (
  <g>
    <rect x="58" y="60" width="112" height="84" rx="30" fill="url(#w-steel)" stroke={S} />
    {range(5).map((i) => (
      <line key={i} x1={78 + i * 18} y1="62" x2={78 + i * 18} y2="142" stroke="#8794aa" strokeWidth="2" />
    ))}
    <rect x="104" y="40" width="18" height="24" rx="4" fill="url(#w-steel-d)" />
    <rect x="132" y="40" width="18" height="24" rx="4" fill="url(#w-steel-d)" />
    <rect x="102" y="34" width="22" height="8" rx="3" fill="url(#w-gold)" />
    <rect x="130" y="34" width="22" height="8" rx="3" fill="url(#w-gold)" />
    <ellipse cx="58" cy="102" rx="26" ry="44" fill="url(#w-dark-h)" />
    {range(4).map((i) => (
      <ellipse key={i} cx="58" cy="102" rx={22 - i * 5} ry={40 - i * 9} fill="none" stroke="#6b7689" strokeWidth="2" />
    ))}
    <ellipse cx="58" cy="102" rx="6" ry="10" fill="url(#w-gold)" />
  </g>
);

const Gear = () => (
  <g>
    <path d={gearPath(84, 98, 62, 50, 18)} fill="#9a5a0a" transform="translate(0 4)" />
    <path d={gearPath(84, 98, 62, 50, 18)} fill="url(#w-gold)" />
    <circle cx="84" cy="98" r="34" fill="#c97812" />
    <circle cx="84" cy="98" r="30" fill="url(#w-gold)" />
    {range(6).map((i) => {
      const [x, y] = polar(84, 98, 20, i * 60);
      return <circle key={i} cx={x} cy={y} r="5" fill="#9a5a0a" />;
    })}
    <circle cx="84" cy="98" r="10" fill="#122043" />
    <path d={gearPath(152, 58, 30, 22, 11)} fill="url(#w-steel)" stroke={S} />
    <circle cx="152" cy="58" r="8" fill="#2a3344" />
  </g>
);

const Clutch = () => (
  <g>
    <circle cx="86" cy="100" r="66" fill="url(#w-dark)" />
    <circle cx="86" cy="100" r="50" fill="#2a3344" />
    {range(6).map((i) => {
      const [x, y] = polar(86, 100, 34, i * 60);
      return <rect key={i} x={x - 7} y={y - 4} width="14" height="8" rx="3" fill="url(#w-gold)" transform={`rotate(${i * 60} ${x} ${y})`} />;
    })}
    <circle cx="86" cy="100" r="16" fill="url(#w-steel)" />
    <circle cx="132" cy="102" r="58" fill="url(#w-steel)" stroke={S} />
    {range(14).map((i) => (
      <path key={i} d="M132 102 L128 60 L136 60 Z" fill="#6f7c93" transform={`rotate(${i * (360 / 14)} 132 102)`} opacity="0.7" />
    ))}
    <circle cx="132" cy="102" r="18" fill="url(#w-dark)" />
  </g>
);

const Gearbox = () => (
  <g>
    <ellipse cx="62" cy="100" rx="40" ry="62" fill="url(#w-steel-d)" />
    <ellipse cx="58" cy="100" rx="34" ry="56" fill="url(#w-steel)" />
    <ellipse cx="58" cy="100" rx="14" ry="22" fill="#2a3344" />
    <path d="M62 44 L150 66 Q166 70 166 88 L166 116 Q166 132 150 136 L62 156 Z" fill="url(#w-steel)" stroke={S} />
    {range(5).map((i) => (
      <path key={i} d={`M${82 + i * 16} ${50 + i * 4} L${82 + i * 16} ${150 - i * 4}`} stroke="#8794aa" strokeWidth="3" />
    ))}
    <rect x="164" y="92" width="26" height="16" rx="5" fill="url(#w-steel-h)" />
    <rect x="100" y="52" width="34" height="14" rx="4" fill="url(#w-gold)" transform="rotate(14 117 59)" />
    <path d="M62 44 L150 66" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" />
  </g>
);

const Piston = () => (
  <g>
    <rect x="88" y="104" width="24" height="54" rx="6" fill="url(#w-steel-d)" />
    <circle cx="100" cy="160" r="20" fill="url(#w-steel)" stroke={S} />
    <circle cx="100" cy="160" r="10" fill="#2a3344" />
    <path d="M56 44 Q100 30 144 44 L144 112 Q100 124 56 112 Z" fill="url(#w-steel-h)" stroke={S} />
    <ellipse cx="100" cy="44" rx="44" ry="13" fill="url(#w-steel)" stroke={S} />
    <ellipse cx="100" cy="44" rx="28" ry="7" fill="#c3cddb" />
    {[60, 68, 76].map((y) => (
      <path key={y} d={`M56 ${y} Q100 ${y + 12} 144 ${y}`} stroke="#2a3344" strokeWidth="3" fill="none" />
    ))}
    <circle cx="100" cy="94" r="10" fill="url(#w-steel-d)" />
  </g>
);

const SparkPlug = () => (
  <g transform="rotate(28 100 100)">
    <rect x="94" y="14" width="12" height="16" rx="3" fill="url(#w-steel-h)" />
    <path d="M86 30 L114 30 L118 96 L82 96 Z" fill="url(#w-ceramic)" stroke="#aab3c2" />
    {range(5).map((i) => (
      <rect key={i} x="84" y={40 + i * 10} width="32" height="4" rx="2" fill="#c3cad6" />
    ))}
    <path d="M76 96 L124 96 L124 120 L76 120 Z" fill="url(#w-steel-h)" stroke={S} />
    <line x1="92" y1="96" x2="92" y2="120" stroke={S} />
    <line x1="108" y1="96" x2="108" y2="120" stroke={S} />
    <rect x="86" y="120" width="28" height="34" fill="url(#w-gold-h)" />
    {range(6).map((i) => (
      <line key={i} x1="86" y1={124 + i * 5} x2="114" y2={121 + i * 5} stroke="#9a5a0a" strokeWidth="1.5" />
    ))}
    <rect x="97" y="154" width="6" height="10" fill="url(#w-steel-h)" />
    <path d="M106 154 L106 168 L98 168" stroke="#8794aa" strokeWidth="4" fill="none" />
  </g>
);

const IgnitionCoil = () => (
  <g transform="rotate(-18 100 100)">
    <rect x="60" y="26" width="80" height="44" rx="10" fill="url(#w-dark)" />
    <rect x="128" y="34" width="26" height="22" rx="4" fill="#2a3344" />
    <rect x="68" y="32" width="64" height="8" rx="4" fill="#fff" opacity="0.15" />
    <rect x="86" y="70" width="28" height="18" rx="3" fill="url(#w-gold-h)" />
    <rect x="88" y="88" width="24" height="64" rx="8" fill="url(#w-dark-h)" />
    {range(4).map((i) => (
      <rect key={i} x="86" y={96 + i * 12} width="28" height="5" rx="2.5" fill="#3a4558" />
    ))}
    <rect x="94" y="152" width="12" height="18" rx="6" fill="url(#w-dark)" />
    <path d="M100 170 l0 10" stroke="#8794aa" strokeWidth="3" />
  </g>
);

const Belt = () => (
  <g>
    <path d="M60 52 L140 40 Q168 38 170 64 L160 124 Q156 150 128 152 L58 156 Q30 156 30 128 L34 78 Q36 56 60 52 Z" fill="none" stroke="url(#w-dark)" strokeWidth="13" strokeLinejoin="round" />
    <path d="M60 52 L140 40 Q168 38 170 64 L160 124 Q156 150 128 152 L58 156 Q30 156 30 128 L34 78 Q36 56 60 52 Z" fill="none" stroke="#5b6577" strokeWidth="1.5" strokeDasharray="3 4" />
    {[
      [62, 80, 26],
      [142, 68, 24],
      [130, 128, 20],
      [62, 130, 22],
    ].map(([x, y, r], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={r} fill="url(#w-steel)" stroke={S} />
        <circle cx={x} cy={y} r={r * 0.55} fill="url(#w-steel-d)" />
        <circle cx={x} cy={y} r={r * 0.22} fill={i === 1 ? "url(#w-gold)" : "#2a3344"} />
      </g>
    ))}
  </g>
);

const EngineMount = () => (
  <g>
    <path d="M30 128 L170 128 L170 150 L30 150 Z" fill="url(#w-steel-d)" />
    <path d="M30 128 L50 114 L190 114 L170 128 Z" fill="url(#w-steel)" />
    <path d="M170 128 L190 114 L190 136 L170 150 Z" fill="#6f7c93" />
    <rect x="64" y="64" width="72" height="54" rx="14" fill="url(#w-dark-h)" />
    <path d="M72 70 L128 70" stroke="#fff" strokeOpacity="0.2" strokeWidth="4" strokeLinecap="round" />
    <path d="M58 62 L142 62 L136 46 L64 46 Z" fill="url(#w-steel)" stroke={S} />
    <rect x="94" y="22" width="12" height="26" rx="2" fill="url(#w-gold-h)" />
    <Bolt x={46} y={138} r={6} />
    <Bolt x={154} y={138} r={6} />
  </g>
);

const Injector = () => (
  <g transform="rotate(24 100 100)">
    <rect x="80" y="18" width="40" height="30" rx="6" fill="url(#w-dark)" />
    <rect x="114" y="24" width="20" height="16" rx="3" fill="#2a3344" />
    <rect x="86" y="48" width="28" height="56" rx="6" fill="url(#w-steel-h)" />
    <rect x="84" y="58" width="32" height="6" rx="3" fill="url(#w-gold)" />
    <rect x="84" y="92" width="32" height="6" rx="3" fill="url(#w-gold)" />
    <path d="M90 104 L110 104 L106 150 L94 150 Z" fill="url(#w-steel-d)" />
    <rect x="90" y="120" width="20" height="7" rx="3.5" fill="#1f2937" />
    <path d="M97 150 L103 150 L101 166 L99 166 Z" fill={S} />
  </g>
);

const Turbo = () => (
  <g>
    <path d="M118 100 m-48 0 a48 48 0 1 0 96 0 a48 48 0 1 0 -96 0" fill="url(#w-dark)" />
    <path d="M118 100 m-34 0 a34 34 0 1 0 68 0" fill="none" stroke="#5a2c0e" strokeWidth="6" opacity="0.6" />
    <circle cx="118" cy="100" r="22" fill="#3a2414" />
    <rect x="70" y="86" width="30" height="28" rx="6" fill="url(#w-steel-d)" />
    <path d="M72 100 m-50 0 a50 50 0 1 0 100 0 a50 50 0 1 0 -100 0" fill="url(#w-steel)" stroke={S} />
    <path d="M72 100 m-36 0 a36 36 0 1 1 72 0" fill="none" stroke="#8794aa" strokeWidth="5" />
    <circle cx="72" cy="100" r="24" fill="url(#w-steel-d)" />
    {range(9).map((i) => (
      <path key={i} d="M72 100 Q78 86 72 78" stroke="#e7ecf4" strokeWidth="3" fill="none" transform={`rotate(${i * 40} 72 100)`} />
    ))}
    <circle cx="72" cy="100" r="6" fill="url(#w-gold)" />
    <rect x="58" y="38" width="28" height="18" rx="4" fill="url(#w-steel-h)" />
  </g>
);

const Gasket = () => (
  <g>
    <path d="M20 120 L58 64 L190 64 L152 120 Z" fill="#5b6577" transform="translate(0 6)" />
    <path d="M20 120 L58 64 L190 64 L152 120 Z" fill="url(#w-steel)" stroke={S} />
    {range(4).map((i) => (
      <g key={i}>
        <ellipse cx={58 + i * 30} cy="92" rx="14" ry="10" fill="#122043" opacity="0.85" />
        <ellipse cx={58 + i * 30} cy="92" rx="14" ry="10" fill="none" stroke="url(#w-gold)" strokeWidth="2.5" />
      </g>
    ))}
    {range(5).map((i) => (
      <g key={i}>
        <circle cx={48 + i * 30} cy="74" r="2.6" fill="#2a3344" />
        <circle cx={40 + i * 30} cy="110" r="2.6" fill="#2a3344" />
      </g>
    ))}
  </g>
);

const Mirror = () => (
  <g>
    <path d="M118 120 L140 150 L160 150 L150 118 Z" fill="url(#w-dark)" />
    <path d="M30 62 Q34 36 72 36 L150 44 Q176 50 172 86 L166 112 Q160 132 130 130 L50 122 Q26 118 28 92 Z" fill="url(#w-navy)" />
    <path d="M42 66 Q46 50 74 50 L146 56 Q162 60 160 84 L156 104 Q152 118 132 116 L56 110 Q40 106 40 90 Z" fill="url(#w-glass)" />
    <path d="M60 58 L100 58 L72 104 L52 102 Z" fill="#fff" opacity="0.35" />
    <path d="M40 44 Q90 30 150 44" stroke="#fff" strokeOpacity="0.4" strokeWidth="3" fill="none" />
    <rect x="96" y="120" width="36" height="6" rx="3" fill="url(#w-gold)" />
  </g>
);

const Bumper = () => (
  <g>
    <path d="M12 78 Q20 58 52 56 L148 56 Q180 58 188 78 L186 118 Q182 142 156 146 L44 146 Q18 142 14 118 Z" fill="url(#w-navy)" />
    <path d="M24 70 Q100 60 176 70" stroke="#fff" strokeOpacity="0.4" strokeWidth="3" fill="none" />
    <path d="M58 96 L142 96 Q150 96 148 106 L144 120 Q142 128 132 128 L68 128 Q58 128 56 120 L52 106 Q50 96 58 96 Z" fill="#0b1226" />
    {range(6).map((i) => (
      <line key={i} x1={66 + i * 14} y1="100" x2={64 + i * 14} y2="124" stroke="#2a3344" strokeWidth="3" />
    ))}
    <ellipse cx="34" cy="112" rx="11" ry="8" fill="#0b1226" />
    <ellipse cx="34" cy="112" rx="6" ry="4" fill="url(#w-lens)" />
    <ellipse cx="166" cy="112" rx="11" ry="8" fill="#0b1226" />
    <ellipse cx="166" cy="112" rx="6" ry="4" fill="url(#w-lens)" />
    <rect x="86" y="80" width="28" height="10" rx="2" fill="url(#w-gold)" />
  </g>
);

const Door = () => (
  <g>
    <path d="M36 92 L60 38 Q64 30 74 30 L150 30 Q160 30 160 40 L164 92 Z" fill="url(#w-dark)" />
    <path d="M50 88 L68 44 Q70 40 76 40 L146 40 Q152 40 152 46 L154 88 Z" fill="url(#w-glass)" />
    <path d="M80 44 L112 44 L82 86 L60 86 Z" fill="#fff" opacity="0.3" />
    <path d="M30 92 L170 92 L172 150 Q172 168 154 168 L48 168 Q30 168 30 150 Z" fill="url(#w-navy)" />
    <path d="M34 112 L168 110" stroke="#5d7cb8" strokeWidth="2" opacity="0.6" />
    <rect x="128" y="118" width="26" height="8" rx="4" fill="url(#w-steel-h)" />
    <path d="M30 96 L170 96" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
  </g>
);

const Wiper = () => (
  <g>
    <path d="M24 136 Q100 52 176 70" stroke="url(#w-dark)" strokeWidth="9" fill="none" strokeLinecap="round" />
    <path d="M28 146 Q100 64 178 82" stroke="#0e121a" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M96 98 L132 156" stroke="url(#w-dark-h)" strokeWidth="10" strokeLinecap="round" />
    <circle cx="134" cy="160" r="12" fill="url(#w-steel)" stroke={S} />
    <circle cx="134" cy="160" r="5" fill="#2a3344" />
    <rect x="86" y="88" width="22" height="14" rx="4" fill="url(#w-gold)" transform="rotate(-25 97 95)" />
  </g>
);

const OilFilter = () => (
  <g>
    <ellipse cx="100" cy="150" rx="46" ry="16" fill="#0f1a38" />
    <rect x="54" y="62" width="92" height="88" fill="url(#w-navy-h)" />
    <rect x="54" y="88" width="92" height="30" fill="url(#w-gold-h)" />
    <rect x="66" y="66" width="10" height="80" fill="#fff" opacity="0.2" />
    {range(9).map((i) => (
      <line key={i} x1={58 + i * 10.5} y1="124" x2={58 + i * 10.5} y2="148" stroke="#0b1226" strokeWidth="2" opacity="0.6" />
    ))}
    <ellipse cx="100" cy="62" rx="46" ry="16" fill="url(#w-steel)" stroke={S} />
    <ellipse cx="100" cy="62" rx="30" ry="9" fill="#2a3344" />
    <ellipse cx="100" cy="62" rx="10" ry="4" fill="url(#w-steel-d)" />
    {range(6).map((i) => {
      const a = (i * 60 * Math.PI) / 180;
      return <circle key={i} cx={100 + 20 * Math.cos(a)} cy={62 + 6 * Math.sin(a)} r="2" fill="#8794aa" />;
    })}
  </g>
);

const AirFilter = () => (
  <g>
    <path d="M22 116 L66 70 L182 70 L138 116 Z" fill="url(#w-dark)" />
    <path d="M22 116 L138 116 L138 132 L22 132 Z" fill="#1f2937" />
    <path d="M138 116 L182 70 L182 86 L138 132 Z" fill="#111827" />
    <path d="M34 110 L70 76 L170 76 L134 110 Z" fill="url(#w-cream)" />
    {range(16).map((i) => (
      <path key={i} d={`M${40 + i * 6} ${110} L${74 + i * 6} ${76}`} stroke="#c79a4a" strokeWidth="1.6" />
    ))}
    <path d="M22 116 L66 70 L182 70" stroke="url(#w-gold)" strokeWidth="3" fill="none" />
  </g>
);

const OilCan = () => (
  <g>
    <path d="M58 56 L130 56 Q150 56 150 76 L150 160 Q150 168 142 168 L58 168 Q50 168 50 160 L50 64 Q50 56 58 56 Z" fill="url(#w-gold-h)" />
    <path d="M120 56 L148 30 L162 40 L150 70" fill="none" stroke="#c97812" strokeWidth="10" strokeLinejoin="round" />
    <rect x="66" y="34" width="34" height="24" rx="4" fill="url(#w-dark)" />
    <rect x="62" y="86" width="76" height="56" rx="6" fill="url(#w-navy)" />
    <path d="M78 104 h44 M78 116 h30" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
    <path d="M100 124 q8 10 0 14 q-8 -4 0 -14" fill="url(#w-gold)" />
    <rect x="58" y="62" width="8" height="98" rx="4" fill="#fff" opacity="0.35" />
  </g>
);

const Headlight = () => (
  <g>
    <path d="M18 70 Q24 48 60 46 L168 58 Q186 62 182 88 L172 132 Q166 150 140 148 L44 138 Q16 132 18 108 Z" fill="url(#w-dark)" />
    <path d="M28 74 Q34 58 62 56 L164 66 Q174 70 172 88 L164 124 Q158 138 138 136 L48 128 Q26 124 28 104 Z" fill="url(#w-glass)" />
    <circle cx="70" cy="94" r="24" fill="#0b1226" />
    <circle cx="70" cy="94" r="18" fill="url(#w-lens)" />
    <circle cx="64" cy="88" r="5" fill="#fff" />
    <circle cx="126" cy="98" r="18" fill="#122043" />
    <circle cx="126" cy="98" r="12" fill="url(#w-lens)" />
    <path d="M40 120 Q100 132 158 124" stroke="url(#w-gold-h)" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M44 66 L120 70" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
  </g>
);

const Taillight = () => (
  <g>
    <path d="M24 80 Q30 58 66 60 L172 78 Q188 84 182 106 L174 128 Q168 144 146 140 L46 126 Q20 120 22 100 Z" fill="#3a0d0d" />
    <path d="M32 84 Q38 68 66 70 L166 86 Q176 90 172 104 L166 122 Q160 134 144 130 L50 118 Q30 114 30 100 Z" fill="url(#w-red)" />
    {range(4).map((i) => (
      <path key={i} d={`M${56 + i * 28} ${74 + i * 4} L${50 + i * 28} ${120 + i * 2}`} stroke="#ffcdd2" strokeOpacity="0.5" strokeWidth="2" />
    ))}
    <path d="M120 88 L166 96 L162 112 L118 104 Z" fill="#fff" opacity="0.55" />
    <path d="M46 78 L140 90" stroke="#fff" strokeWidth="3" opacity="0.6" strokeLinecap="round" />
  </g>
);

const Bulb = () => (
  <g transform="rotate(-20 100 100)">
    <path d="M80 40 Q80 22 100 22 Q120 22 120 40 L120 100 L80 100 Z" fill="url(#w-glass)" stroke="#9fb6da" />
    <path d="M92 50 Q100 40 108 50 Q100 60 92 50" stroke="url(#w-gold)" strokeWidth="3" fill="none" />
    <line x1="94" y1="54" x2="94" y2="100" stroke="#8794aa" strokeWidth="2" />
    <line x1="106" y1="54" x2="106" y2="100" stroke="#8794aa" strokeWidth="2" />
    <rect x="70" y="100" width="60" height="14" rx="4" fill="url(#w-steel-h)" />
    <rect x="78" y="114" width="44" height="30" rx="4" fill="url(#w-dark-h)" />
    <rect x="86" y="144" width="8" height="18" fill="url(#w-gold-h)" />
    <rect x="106" y="144" width="8" height="18" fill="url(#w-gold-h)" />
    <path d="M86 30 Q92 26 96 34" stroke="#fff" strokeWidth="3" fill="none" />
  </g>
);

const Wheel = () => (
  <g>
    <circle cx="100" cy="98" r="78" fill="#0e121a" />
    <circle cx="100" cy="96" r="78" fill="url(#w-dark)" />
    {range(36).map((i) => {
      const [x1, y1] = polar(100, 96, 70, i * 10);
      const [x2, y2] = polar(100, 96, 78, i * 10 + 4);
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#5b6577" strokeWidth="3" />;
    })}
    <circle cx="100" cy="96" r="52" fill="url(#w-steel-d)" />
    <circle cx="100" cy="96" r="48" fill="url(#w-disc)" />
    {range(5).map((i) => (
      <path key={i} d="M100 96 L92 52 Q100 48 108 52 Z" fill="#3b4659" transform={`rotate(${i * 72 + 36} 100 96)`} />
    ))}
    <circle cx="100" cy="96" r="14" fill="url(#w-gold)" />
    <circle cx="100" cy="96" r="5" fill="#9a5a0a" />
  </g>
);

const Rim = () => (
  <g>
    <ellipse cx="108" cy="100" rx="66" ry="74" fill="url(#w-steel-d)" />
    <ellipse cx="96" cy="100" rx="66" ry="74" fill="url(#w-steel)" stroke={S} />
    <ellipse cx="96" cy="100" rx="54" ry="61" fill="#2a3344" />
    {range(10).map((i) => (
      <path key={i} d="M96 100 L88 44 Q96 40 104 44 Z" fill="url(#w-steel-h)" transform={`rotate(${i * 36} 96 100)`} />
    ))}
    <ellipse cx="96" cy="100" rx="16" ry="18" fill="url(#w-steel)" stroke={S} />
    <ellipse cx="96" cy="100" rx="7" ry="8" fill="url(#w-gold)" />
    <path d="M44 72 Q60 36 96 30" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" fill="none" strokeLinecap="round" />
  </g>
);

export const partArts: Record<string, () => ReactNode> = {
  "brake-disc": BrakeDisc,
  "brake-pads": BrakePads,
  caliper: Caliper,
  shock: Shock,
  spring: Spring,
  "control-arm": ControlArm,
  "cv-axle": CvAxle,
  battery: Battery,
  alternator: Alternator,
  starter: Starter,
  sensor: Sensor,
  radiator: Radiator,
  "water-pump": WaterPump,
  thermostat: Thermostat,
  fan: Fan,
  "ac-compressor": AcCompressor,
  gear: Gear,
  clutch: Clutch,
  gearbox: Gearbox,
  piston: Piston,
  "spark-plug": SparkPlug,
  "ignition-coil": IgnitionCoil,
  belt: Belt,
  "engine-mount": EngineMount,
  injector: Injector,
  turbo: Turbo,
  gasket: Gasket,
  mirror: Mirror,
  bumper: Bumper,
  door: Door,
  wiper: Wiper,
  "oil-filter": OilFilter,
  "air-filter": AirFilter,
  "oil-can": OilCan,
  headlight: Headlight,
  taillight: Taillight,
  bulb: Bulb,
  wheel: Wheel,
  rim: Rim,
};

export const illustrationKeys = Object.keys(partArts);

export const illustrationLabels: Record<string, string> = {
  "brake-disc": "هوب فرامل", "brake-pads": "فحمات", caliper: "كاليبر", shock: "مساعد", spring: "سست", "control-arm": "مقص",
  "cv-axle": "عكس", battery: "بطارية", alternator: "دينمو", starter: "سلف", sensor: "حساس", radiator: "رديتر",
  "water-pump": "طرمبة", thermostat: "بلف حرارة", fan: "مروحة", "ac-compressor": "كمبروسر", gear: "ترس", clutch: "كلتش",
  gearbox: "جير", piston: "بستم", "spark-plug": "بواجي", "ignition-coil": "كويل", belt: "سير", "engine-mount": "كرسي مكينة",
  injector: "بخاخ", turbo: "تيربو", gasket: "وجه رأس", mirror: "مراية", bumper: "صدام", door: "باب", wiper: "مساحات",
  "oil-filter": "فلتر زيت", "air-filter": "فلتر هواء", "oil-can": "زيت", headlight: "شمعة أمامية", taillight: "شمعة خلفية",
  bulb: "لمبة", wheel: "إطار", rim: "جنط",
};
