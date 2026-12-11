import type { SVGProps } from 'react';

/* Lithotheca icon set — 24px grid, 1.25 stroke, round caps. */
const P: Record<string, JSX.Element> = {
  atrium: <><path d="M3 10.5 12 4l9 6.5" /><path d="M5 10v9h14v-9" /><path d="M9 19v-5h6v5" /></>,
  catalogue: <><rect x="3.5" y="4" width="7" height="7" rx="1" /><rect x="13.5" y="4" width="7" height="7" rx="1" /><rect x="3.5" y="14" width="7" height="6" rx="1" /><rect x="13.5" y="14" width="7" height="6" rx="1" /></>,
  pack: <><path d="M6 3.5h12l.6 2-1 1 1 1-.6 13h-12L4.8 7.5l1-1-1-1z" /><path d="M6.5 8h11" /><path d="m12 11 2.5 2.5L12 16l-2.5-2.5z" /></>,
  atlas: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z" /></>,
  study: <><path d="M10 3.5h4" /><path d="M12 3.5v4" /><circle cx="12" cy="10" r="2.5" /><path d="M12 12.5v3" /><path d="M7 20.5h10" /><path d="M9 15.5h6l1 5H8z" /><path d="M16.5 8.5c2 1.2 3 3 3 5" /></>,
  cabinet: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  loupe: <><circle cx="10" cy="10" r="6.5" /><path d="m14.8 14.8 5.2 5.2" /><path d="M10 7v6M7 10h6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  lang: <><path d="M4 5.5h9M8.5 3.5v2M6 5.5c.6 3.3 3 6 6 7.5M11 5.5c-.8 3.6-3.4 6.6-7 8" /><path d="m13 20.5 3.5-9 3.5 9M14.2 17.5h4.6" /></>,
  microscope: <><path d="m9 3.5 4 2-3.5 7-4-2z" /><path d="M7.5 12.5 6 15.5" /><path d="M13 9.5a5.5 5.5 0 0 1 1 9H6" /><path d="M4.5 20.5h15" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  arrowRight: <path d="M5 12h14m-5-5 5 5-5 5" />,
  arrowLeft: <path d="M19 12H5m5-5-5 5 5 5" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  reset: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4.5v3.5H8" /></>,
  rotate: <><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v4h-4" /></>,
  polar: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17" /><path d="M8 5.5v13M16 5.5v13" opacity=".5" /></>,
  crystal: <><path d="M12 2.5 18 7v8l-6 6.5L6 15V7z" /><path d="M6 7l6 3.5L18 7M12 10.5v11" /></>,
  layers: <><path d="m12 4 8.5 4.5L12 13 3.5 8.5z" /><path d="m3.5 12.5 8.5 4.5 8.5-4.5" /><path d="m3.5 16.5 8.5 4.5 8.5-4.5" /></>,
  compare: <><rect x="3.5" y="4.5" width="7" height="15" rx="1.2" /><rect x="13.5" y="4.5" width="7" height="15" rx="1.2" /><path d="M7 9h0M17 9h0" strokeWidth="2.4" /></>,
  quiz: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.7" /><path d="M12 17h0" strokeWidth="2.2" /></>,
  book: <><path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z" /><path d="M5 18a2 2 0 0 1 2-2h10.5" /><path d="M9 8.5h5" /></>,
  forge: <><path d="M4.5 10.5h15l-2 9h-11z" /><path d="M9 10.5c0-2.5 1.5-3 1.5-5.5 1.6 1 3.5 2.6 3.5 5.5" /></>,
  medal: <><circle cx="12" cy="14.5" r="5" /><path d="M8.5 3.5 10 10M15.5 3.5 14 10" /><path d="m12 12.3.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" /></>,
  share: <><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="6" r="2.5" /><circle cx="17.5" cy="18" r="2.5" /><path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6" /></>,
  ticket: <><path d="M3.5 7.5h17v3a1.5 1.5 0 0 0 0 3v3h-17v-3a1.5 1.5 0 0 0 0-3z" /><path d="M14.5 7.5v9" strokeDasharray="1.5 1.8" /></>,
  dust: <><path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" /><path d="m18 15 .8 2.2 2.2.8-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" /></>,
  hand: <><path d="M4.5 14.5c2-6 6-9.5 10-9.5 3.5 0 5 2.5 5 5 0 4.5-4 9-9 9-3.5 0-6-2-6-4.5z" /><path d="M9 12.5c1-2 2.6-3 4.5-3" /></>,
  filter: <path d="M4 5.5h16l-6.2 7.3v5.2l-3.6 1.5v-6.7z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  lock: <><rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  sparkle: <path d="m12 3 1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />,
  download: <><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5" /><path d="M5 19.5h14" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6h0" strokeWidth="1.6" /></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="1.2" /><path d="M3.5 9h17M12 9v11" /><path d="M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9z" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  grid: <><path d="M4 4h16v16H4z" /><path d="M4 12h16M12 4v16" /></>,
  globePin: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  hourglass: <><path d="M6.5 3.5h11M6.5 20.5h11" /><path d="M7.5 3.5c0 5 9 5 9 8.5s-9 3.5-9 8.5M16.5 3.5c0 5-9 5-9 8.5s9 3.5 9 8.5" /></>,
  sliders: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.2" fill="var(--bg)" /><circle cx="15" cy="17" r="2.2" fill="var(--bg)" /></>,
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 20, strokeWidth = 1.25, ...rest }: { name: string; size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {P[name] ?? P.info}
    </svg>
  );
}

/** Regime glyphs for the atlas & legends. */
export function RegimeGlyph({ glyph, color, size = 12, filled = true }: { glyph: string; color: string; size?: number; filled?: boolean }) {
  const f = filled ? color : 'none';
  const common = { fill: f, stroke: color, strokeWidth: 1.4 };
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      {glyph === 'square' && <rect x="2" y="2" width="8" height="8" {...common} />}
      {glyph === 'triangle' && <path d="M6 1.5 10.8 10H1.2z" {...common} />}
      {glyph === 'diamond' && <path d="M6 1 11 6 6 11 1 6z" {...common} />}
      {glyph === 'circle' && <circle cx="6" cy="6" r="4.3" {...common} />}
      {glyph === 'hexagon' && <path d="M3.5 1.7h5L11 6l-2.5 4.3h-5L1 6z" {...common} />}
      {glyph === 'ring' && <><circle cx="6" cy="6" r="4.3" fill="none" stroke={color} strokeWidth="1.4" /><circle cx="6" cy="6" r="1.7" fill={color} /></>}
    </svg>
  );
}
