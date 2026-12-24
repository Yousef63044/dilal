import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="shell">
      <div className="empty" style={{ paddingBlock: 'clamp(3rem, 12vw, 7rem)' }}>
        <span className="num" style={{ fontFamily: 'var(--font-display)', fontSize: '4rem', color: 'var(--line-strong)' }}>
          ٤٠٤
        </span>
        <h1 style={{ fontSize: '1.8rem' }}>الصفحة مش موجودة</h1>
        <p>يمكن الرابط قديم، أو الصفحة اتنقلت.</p>
        <div className="row" style={{ gap: '0.6rem' }}>
          <Link to="/" className="btn btn--brand btn--sm">
            الصفحة الرئيسية
          </Link>
          <Link to="/shop" className="btn btn--ghost btn--sm">
            المتجر
          </Link>
        </div>
      </div>
    </div>
  );
}
