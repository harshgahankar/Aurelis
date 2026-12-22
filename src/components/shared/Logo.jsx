import { MONOGRAM, WORDMARK } from '../../assets/brand.js';

export function Monogram({ size = 26, className = '' }) {
  return <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true" fill="currentColor"><path d={MONOGRAM.chevron} /><path d={MONOGRAM.blade} /></svg>;
}
export function Wordmark({ height = 11, weight = 2.1, className = '' }) {
  return (
    <svg viewBox={`-2 -2 ${WORDMARK.width + 4} 24`} height={height} width={(height * (WORDMARK.width + 4)) / 24} className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={weight}>
      {WORDMARK.glyphs.map((g, i) => <path key={i} d={g.d} transform={`translate(${g.x} 0)`} />)}
    </svg>
  );
}
