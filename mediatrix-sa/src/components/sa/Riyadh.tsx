/* Riyadh skyline in fine gold line-art that draws itself (Kingdom Centre, Al Faisaliah, palms). */
export function RiyadhLine({ className = "" }: { className?: string }) {
  const draw = (d: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1, style: { animation: `skyDraw 2.6s cubic-bezier(.45,0,.2,1) ${d}s forwards` } });
  return (
    <svg viewBox="0 0 600 230" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <linearGradient id="rl-g" x1="0" x2="1">
          <stop offset="0" stopColor="#c9a96e" stopOpacity="0" />
          <stop offset=".2" stopColor="#c9a96e" />
          <stop offset=".8" stopColor="#a8875a" />
          <stop offset="1" stopColor="#c9a96e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rl-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9bd86" />
          <stop offset="1" stopColor="#a8875a" />
        </linearGradient>
      </defs>
      <g stroke="url(#rl-v)" strokeWidth="1.6">
        {/* Kingdom Centre */}
        <path d="M352 222 C356 150 360 90 368 34 Q380 100 392 34 C400 90 404 150 408 222" {...draw(0.2)} />
        <path d="M371 56 H389" {...draw(1.4)} />
        <path d="M366 222 V120 M394 222 V120" strokeOpacity=".45" strokeWidth="1" {...draw(0.9)} />
        {/* Al Faisaliah */}
        <path d="M190 222 L220 60 L250 222" {...draw(0.5)} />
        <circle cx="220" cy="104" r="9" {...draw(1.1)} />
        <path d="M220 60 V30" {...draw(1.6)} />
        <path d="M205 150 H235 M200 180 H240" strokeOpacity=".45" strokeWidth="1" {...draw(1.2)} />
        {/* mid-rise blocks */}
        <path d="M100 222 V150 H128 V222 M136 222 V172 H160 V222 M268 222 V140 H292 V222 M300 222 V176 H330 V222 M430 222 V160 H456 V222 M464 222 V182 H494 V222" strokeOpacity=".55" strokeWidth="1.1" {...draw(0.8)} />
        {/* palms */}
        <path d="M60 222 C62 190 64 175 70 160 M70 160 C58 154 50 156 44 162 M70 160 C80 150 90 150 96 156 M70 160 C66 146 58 140 50 140 M70 160 C76 146 86 140 94 142" strokeOpacity=".7" {...draw(1.0)} />
        <path d="M536 222 C534 190 532 176 526 162 M526 162 C538 156 546 158 552 164 M526 162 C516 152 506 152 500 158 M526 162 C530 148 538 142 546 142 M526 162 C520 148 510 142 502 144" strokeOpacity=".7" {...draw(1.1)} />
      </g>
      <path d="M0 222 H600" stroke="url(#rl-g)" strokeWidth="1.4" {...draw(0)} />
      {/* beacon on Kingdom Centre */}
      <circle cx="380" cy="56" r="2.6" fill="#e6c98e">
        <animate attributeName="opacity" values=".2;1;.2" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <style>{`@keyframes skyDraw{to{stroke-dashoffset:0}}`}</style>
    </svg>
  );
}
