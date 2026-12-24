import { IconStar } from './Icons.jsx';

export function Rating({ value, count, showCount = true }) {
  if (!value) return null;
  const full = Math.round(value);
  return (
    <span className="rating" aria-label={`التقييم ${value} من 5`}>
      <span className="rating__stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <IconStar key={i} filled={i < full} />
        ))}
      </span>
      <span className="num">{value.toFixed(1)}</span>
      {showCount && count ? <span className="num">({count})</span> : null}
    </span>
  );
}
