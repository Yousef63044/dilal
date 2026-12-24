import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart.jsx';
import { money } from '../lib/format.js';
import { IconArrow, IconBag, IconTruck } from '../components/Icons.jsx';
import { Stepper } from '../components/Stepper.jsx';

const FREE_SHIPPING = 90000;

export default function Cart() {
  const { lines, subtotalCents, setQuantity, remove, count } = useCart();
  const remaining = Math.max(0, FREE_SHIPPING - subtotalCents);
  const progress = Math.min(100, Math.round((subtotalCents / FREE_SHIPPING) * 100));

  if (lines.length === 0) {
    return (
      <div className="shell">
        <div className="empty" style={{ paddingBlock: 'clamp(3rem, 12vw, 7rem)' }}>
          <IconBag size={46} />
          <h1 style={{ fontSize: '1.9rem' }}>سلتك فاضية</h1>
          <p>لسه ما اخترتش حاجة. الحبوب تُحمّص الثلاثاء القادم — اطلب قبلها.</p>
          <Link to="/shop" className="btn btn--brand" style={{ marginBlockStart: '0.5rem' }}>
            تسوّق الآن
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="مسار التصفح">
            <Link to="/">الرئيسية</Link>
            <span className="breadcrumb__sep">/</span>
            <span>السلة</span>
          </nav>
          <h1 style={{ marginBlockStart: '0.5rem' }}>سلتك ({count})</h1>
        </div>
      </div>

      <div className="shell cart-layout">
        <div>
          <div className="progress" style={{ marginBlock: '0.5rem 1rem' }}>
            <div className="progress__track">
              <div className="progress__bar" style={{ inlineSize: `${progress}%` }} />
            </div>
            <span>
              {remaining === 0
                ? 'الشحن مجاني على هذا الطلب'
                : `أضف ${money(remaining)} للحصول على شحن مجاني`}
            </span>
          </div>

          {lines.map((line) => (
            <div key={`${line.variantId}-${line.grind ?? ''}`} className="cart-line">
              <Link to={`/product/${line.slug}`} className="cart-line__media">
                {line.image ? <img src={line.image} alt={line.name} loading="lazy" /> : null}
              </Link>
              <div className="cart-line__body">
                <Link to={`/product/${line.slug}`} className="cart-line__name">
                  {line.name}
                </Link>
                <span className="cart-line__meta">
                  {[line.variantLabel, line.grind].filter(Boolean).join(' · ')}
                </span>
                <div className="cart-line__controls">
                  <Stepper value={line.quantity} onChange={(qty) => setQuantity(line.variantId, line.grind, qty)} />
                  <button
                    type="button"
                    className="cart-line__remove"
                    onClick={() => remove(line.variantId, line.grind)}
                  >
                    إزالة
                  </button>
                </div>
              </div>
              <div className="cart-line__price num">{money(line.priceCents * line.quantity)}</div>
            </div>
          ))}

          <div className="row" style={{ marginBlockStart: '1.25rem', justifyContent: 'space-between' }}>
            <Link to="/shop" className="link-arrow">
              <IconArrow size={16} />
              متابعة التسوق
            </Link>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              <IconTruck size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> التوصيل ٢–٤ أيام عمل
            </span>
          </div>
        </div>

        <aside className="summary">
          <h2 className="summary__title">ملخص الطلب</h2>
          <div className="summary__row">
            <span>المجموع الفرعي</span>
            <span className="num">{money(subtotalCents)}</span>
          </div>
          <div className="summary__row">
            <span>الشحن</span>
            <span className="num muted">يُحسب في الخطوة التالية</span>
          </div>
          <div className="summary__row summary__row--total">
            <span>الإجمالي المتوقع</span>
            <b className="num">{money(subtotalCents)}</b>
          </div>
          <Link to="/checkout" className="btn btn--brand btn--block">
            إتمام الطلب
            <IconArrow size={16} className="btn__icon" />
          </Link>
          <p className="muted" style={{ fontSize: '0.72rem', textAlign: 'center' }}>
            الدفع عند الاستلام فقط — لا توجد مدفوعات إلكترونية
          </p>
        </aside>
      </div>
    </>
  );
}
