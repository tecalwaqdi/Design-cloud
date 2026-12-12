/** تدرجات مشتركة لكل رسومات القطع — تُضاف مرة واحدة في الصفحة */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden focusable="false">
      <defs>
        <linearGradient id="w-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f8fc" />
          <stop offset="0.45" stopColor="#cdd6e3" />
          <stop offset="1" stopColor="#8794aa" />
        </linearGradient>
        <linearGradient id="w-steel-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8794aa" />
          <stop offset="0.35" stopColor="#eef2f8" />
          <stop offset="0.6" stopColor="#c3cddb" />
          <stop offset="1" stopColor="#6f7c93" />
        </linearGradient>
        <linearGradient id="w-steel-d" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#aab5c6" />
          <stop offset="1" stopColor="#56627a" />
        </linearGradient>
        <radialGradient id="w-disc" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#c9d2df" />
          <stop offset="1" stopColor="#7a879d" />
        </radialGradient>
        <linearGradient id="w-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5568" />
          <stop offset="1" stopColor="#151b26" />
        </linearGradient>
        <linearGradient id="w-dark-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#151b26" />
          <stop offset="0.4" stopColor="#4a5568" />
          <stop offset="1" stopColor="#10151e" />
        </linearGradient>
        <linearGradient id="w-navy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b5ba5" />
          <stop offset="1" stopColor="#122043" />
        </linearGradient>
        <linearGradient id="w-navy-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#122043" />
          <stop offset="0.45" stopColor="#3b5ba5" />
          <stop offset="1" stopColor="#0f1a38" />
        </linearGradient>
        <linearGradient id="w-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset="0.5" stopColor="#f2a33a" />
          <stop offset="1" stopColor="#b8680c" />
        </linearGradient>
        <linearGradient id="w-gold-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8680c" />
          <stop offset="0.45" stopColor="#ffd98a" />
          <stop offset="1" stopColor="#c97812" />
        </linearGradient>
        <linearGradient id="w-copper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3c08f" />
          <stop offset="1" stopColor="#9a4f1c" />
        </linearGradient>
        <linearGradient id="w-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#cfe3ff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#7fa6e0" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="w-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a80" />
          <stop offset="0.5" stopColor="#e53935" />
          <stop offset="1" stopColor="#8e1414" />
        </linearGradient>
        <linearGradient id="w-ceramic" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d8dde6" />
          <stop offset="0.4" stopColor="#ffffff" />
          <stop offset="1" stopColor="#bcc4d1" />
        </linearGradient>
        <linearGradient id="w-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4dc" />
          <stop offset="1" stopColor="#e9c98d" />
        </linearGradient>
        <radialGradient id="w-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0a1430" stopOpacity="0.28" />
          <stop offset="1" stopColor="#0a1430" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="w-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="w-lens" cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#dbe8ff" />
          <stop offset="1" stopColor="#3b5ba5" />
        </radialGradient>
      </defs>
    </svg>
  );
}
