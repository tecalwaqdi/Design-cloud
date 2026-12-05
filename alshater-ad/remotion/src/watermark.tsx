import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeInOut } from './fx';
import { Mark, Wordmark } from './logo';

/** Anti-theft watermark (client request): a faint, slowly turning logo mark behind the content plus a small logo
 *  bug that moves to a different corner every few seconds, so it can't be cropped out or blurred in one place.
 *  `tone` = 'light' on dark pages, 'dark' on light pages. */
const SPOTS: [number, number][] = [
  [80, 260], [700, 260], [700, 1560], [80, 1560], [390, 900],
];
export const Watermark: React.FC<{ tone?: 'light' | 'dark'; every?: number }> = ({ tone = 'light', every = 150 }) => {
  const f = useCurrentFrame();
  const k = Math.floor(f / every);
  const t = (f % every) / every;
  const a = SPOTS[k % SPOTS.length];
  const b = SPOTS[(k + 1) % SPOTS.length];
  // hold most of the cycle, glide to the next corner in the last 15 %
  const m = interpolate(t, [0.85, 1], [0, 1], { ...clamp, easing: easeInOut });
  const x = a[0] + (b[0] - a[0]) * m;
  const y = a[1] + (b[1] - a[1]) * m;
  const ink = tone === 'light' ? '#ffffff' : '#081854';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* big faint mark in the middle */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: tone === 'light' ? 0.05 : 0.06 }}>
        <div style={{ transform: `rotate(${f * 0.15}deg)` }}>
          <Mark size={820} mono={ink} />
        </div>
      </AbsoluteFill>
      {/* moving logo bug */}
      <div style={{ position: 'absolute', left: x, top: y, width: 300, opacity: 0.22, display: 'flex', alignItems: 'center', gap: 10, direction: 'ltr' }}>
        <Mark size={70} mono={ink} />
        <div style={{ filter: tone === 'dark' ? 'brightness(0) saturate(100%) invert(9%) sepia(60%) saturate(4000%) hue-rotate(225deg)' : undefined }}>
          <Wordmark width={210} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
