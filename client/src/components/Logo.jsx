/** Brand mark: a dallah (Arabic coffee pot) drawn as a single-weight line. */
export function DallahMark({ className = 'brand__mark', title }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <path d="M20 38.5h8" />
      <path d="M17.5 24.5c0 8 2 14 6.5 14s6.5-6 6.5-14" />
      <path d="M20.5 24.5V19.5h7v5" />
      <path d="M20.5 19.5c0-2.4 7-2.4 7 0" />
      <path d="M24 17v-2.6" />
      <circle cx="24" cy="12.6" r="1.5" />
      <path d="M17.5 26.5c-4.2-.4-6.8-3.4-7.6-7.4l3.1-.5c.8 3.4 2.2 5.4 4.6 6" />
      <path d="M30.5 26c3.9.4 5.4 2.8 4.5 5.6-.7 2.1-2.5 2.9-4.3 2.9" />
    </svg>
  );
}

export function Logo({ latin = true }) {
  return (
    <span className="brand">
      <DallahMark />
      <span className="brand__word">
        <span className="brand__name">دِلَال</span>
        {latin ? <span className="brand__latin">DILAL</span> : null}
      </span>
    </span>
  );
}
