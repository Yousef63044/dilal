import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart.jsx';
import { money } from '../lib/format.js';
import { IconBag, IconClose } from './Icons.jsx';
import { Stepper } from './Stepper.jsx';

const FREE_SHIPPING = 90000;

export function CartDrawer() {
  const { isOpen, closeCart, lines, subtotalCents, setQuantity, remove, count } = useCart();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('is-locked');
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('is-locked');
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const remaining = Math.max(0, FREE_SHIPPING - subtotalCents);
  const progress = Math.min(100, Math.round((subtotalCents / FREE_SHIPPING) * 100));

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="سلة الشراء">
      <button type="button" className="drawer__scrim" aria-label="إغلاق السلة" onClick={closeCart} />
      <div className="drawer__panel" ref={panelRef} tabIndex={-1}>
        <div className="drawer__head">
          <div className="row" style={{ gap: '0.5rem' }}>
            <IconBag size={18} />
            <strong>سلتك</strong>
            <span className="muted num" style={{ fontSize: '0.8rem' }}>
              ({count})
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={closeCart} aria-label="إغلاق">
            <IconClose />
          </button>
        </div>

        <div className="drawer__body">
          {lines.length === 0 ? (
            <div className="empty">
              <IconBag size={40} />
              <p>سلتك فاضية لسه.</p>
              <Link to="/shop" className="btn btn--brand btn--sm" onClick={closeCart}>
                ابدأ التسوق
              </Link>
            </div>
          ) : (
            <>
              <div className="progress" style={{ marginBlockEnd: '1rem' }}>
                <div className="progress__track">
                  <div className="progress__bar" style={{ inlineSize: `${progress}%` }} />
                </div>
                <span>
                  {remaining === 0
                    ? 'مبروك، الشحن مجاني على هذا الطلب'
                    : `باقي ${money(remaining)} للشحن المجاني`}
                </span>
              </div>

              {lines.map((line) => (
                <div key={`${line.variantId}-${line.grind ?? ''}`} className="cart-line">
                  <Link to={`/product/${line.slug}`} className="cart-line__media" onClick={closeCart}>
                    {line.image ? <img src={line.image} alt={line.name} loading="lazy" /> : null}
                  </Link>
                  <div className="cart-line__body">
                    <Link to={`/product/${line.slug}`} onClick={closeCart} className="cart-line__name">
                      {line.name}
                    </Link>
                    <span className="cart-line__meta">
                      {[line.variantLabel, line.grind].filter(Boolean).join(' · ')}
                    </span>
                    <div className="cart-line__controls">
                      <Stepper
                        value={line.quantity}
                        onChange={(qty) => setQuantity(line.variantId, line.grind, qty)}
                      />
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
            </>
          )}
        </div>

        {lines.length > 0 ? (
          <div className="drawer__foot">
            <div className="summary__row summary__row--total" style={{ paddingBlockStart: 0, borderTop: 0 }}>
              <span>المجموع الفرعي</span>
              <b className="num">{money(subtotalCents)}</b>
            </div>
            <Link to="/checkout" className="btn btn--brand btn--block" onClick={closeCart}>
              إتمام الطلب
            </Link>
            <Link to="/cart" className="btn btn--ghost btn--block" onClick={closeCart}>
              عرض السلة
            </Link>
            <p className="muted" style={{ fontSize: '0.72rem', textAlign: 'center' }}>
              الشحن يُحسب حسب المحافظة في صفحة الدفع
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
