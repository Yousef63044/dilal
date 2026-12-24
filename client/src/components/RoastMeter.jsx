import { ROAST } from '../lib/format.js';

export function RoastMeter({ level }) {
  const roast = ROAST[level];
  if (!roast) return null;
  return (
    <span className="roast-meter" title={`تحميص ${roast.label}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`roast-meter__dot ${i < roast.level ? 'is-on' : ''}`} />
      ))}
      <span className="muted" style={{ fontSize: '0.72rem', marginInlineStart: '0.35rem' }}>
        {roast.label}
      </span>
    </span>
  );
}
