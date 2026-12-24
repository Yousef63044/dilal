import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { money } from '../lib/format.js';
import { useToast } from '../components/Toast.jsx';
import { IconArrow, IconBag, IconLock, IconTruck } from '../components/Icons.jsx';

const EMPTY = { name: '', phone: '', email: '', governorateSlug: 'cairo', address: '', notes: '' };

export default function Checkout() {
  const { lines, payload, subtotalCents, clear } = useCart();
  const navigate = useNavigate();
  const { push } = useToast();

  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [quote, setQuote] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState('');

  useEffect(() => {
    api.meta().then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    if (lines.length === 0) return;
    let alive = true;
    api
      .quote({ items: payload, governorateSlug: form.governorateSlug })
      .then((result) => alive && setQuote(result))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [payload, form.governorateSlug, lines.length]);

  const governorates = meta?.governorates ?? [];

  // Prices in the summary come from the server quote when it has arrived, so
  // the numbers on screen are the same ones the order will be written with.
  const pricedLines = useMemo(() => {
    const byKey = new Map(
      (quote?.lines ?? []).map((line) => [`${line.variantId}:${line.grind ?? ''}`, line])
    );
    return lines.map((line) => {
      const priced = byKey.get(`${line.variantId}:${line.grind ?? ''}`);
      return {
        ...line,
        priceCents: priced?.unitPriceCents ?? line.priceCents,
        quantity: priced?.quantity ?? line.quantity,
        lineTotalCents: priced?.lineTotalCents ?? line.priceCents * line.quantity,
      };
    });
  }, [lines, quote]);
  const selectedGov = useMemo(
    () => governorates.find((g) => g.slug === form.governorateSlug),
    [governorates, form.governorateSlug]
  );

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  if (lines.length === 0) {
    return (
      <div className="shell">
        <div className="empty" style={{ paddingBlock: 'clamp(3rem, 12vw, 7rem)' }}>
          <IconBag size={46} />
          <h1 style={{ fontSize: '1.9rem' }}>لا يمكن إتمام طلب فارغ</h1>
          <p>أضف منتجًا واحدًا على الأقل قبل الدفع.</p>
          <Link to="/shop" className="btn btn--brand">
            تسوّق الآن
          </Link>
        </div>
      </div>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setTopError('');
    setErrors({});
    try {
      const result = await api.createOrder({
        items: payload,
        governorateSlug: form.governorateSlug,
        address: form.address,
        notes: form.notes,
        paymentMethod: 'cod',
        customer: { name: form.name, phone: form.phone, email: form.email },
      });
      clear();
      navigate(`/order/${result.order.orderNumber}`, {
        state: { order: result.order, phone: form.phone, justPlaced: true },
      });
    } catch (err) {
      if (err.details?.fields) {
        setErrors(err.details.fields);
        setTopError('راجع الحقول المعلّمة بالأحمر');
      } else {
        setTopError(err.message || 'تعذّر إتمام الطلب، حاول مرة أخرى');
      }
      push(err.message || 'تعذّر إتمام الطلب', 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="مسار التصفح">
            <Link to="/">الرئيسية</Link>
            <span className="breadcrumb__sep">/</span>
            <Link to="/cart">السلة</Link>
            <span className="breadcrumb__sep">/</span>
            <span>إتمام الطلب</span>
          </nav>
          <h1 style={{ marginBlockStart: '0.5rem' }}>إتمام الطلب</h1>
          <p className="lede">لا تحتاج حسابًا. املأ بيانات التوصيل وسنتصل بك لتأكيد الطلب.</p>
        </div>
      </div>

      <form className="shell checkout-layout" onSubmit={submit} noValidate>
        <div>
          {topError ? <div className="alert alert--error" style={{ marginBlockEnd: '1rem' }}>{topError}</div> : null}

          <section className="form-block">
            <h2 className="form-block__title">
              <span>١</span> بيانات التواصل
            </h2>
            <div className="form-grid form-grid--2">
              <label className="field">
                <span className="field__label">
                  الاسم بالكامل <span>*</span>
                </span>
                <input
                  className="input"
                  value={form.name}
                  onChange={set('name')}
                  aria-invalid={Boolean(errors.name)}
                  autoComplete="name"
                  placeholder="مثال: منة الله شريف"
                />
                {errors.name ? <span className="field__error">{errors.name}</span> : null}
              </label>
              <label className="field">
                <span className="field__label">
                  رقم الموبايل <span>*</span>
                </span>
                <input
                  className="input num"
                  value={form.phone}
                  onChange={set('phone')}
                  aria-invalid={Boolean(errors.phone)}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="01012345678"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                />
                {errors.phone ? (
                  <span className="field__error">{errors.phone}</span>
                ) : (
                  <span className="field__hint">سنتصل بك على هذا الرقم لتأكيد الطلب</span>
                )}
              </label>
              <label className="field" style={{ gridColumn: '1 / -1' }}>
                <span className="field__label">البريد الإلكتروني (اختياري)</span>
                <input
                  className="input"
                  value={form.email}
                  onChange={set('email')}
                  aria-invalid={Boolean(errors.email)}
                  autoComplete="email"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                  placeholder="you@example.com"
                />
                {errors.email ? <span className="field__error">{errors.email}</span> : null}
              </label>
            </div>
          </section>

          <section className="form-block">
            <h2 className="form-block__title">
              <span>٢</span> عنوان التوصيل
            </h2>
            <div className="form-grid form-grid--2">
              <label className="field">
                <span className="field__label">
                  المحافظة <span>*</span>
                </span>
                <select className="select" value={form.governorateSlug} onChange={set('governorateSlug')}>
                  {governorates.map((gov) => (
                    <option key={gov.slug} value={gov.slug}>
                      {gov.name} — {money(gov.shippingCents)}
                    </option>
                  ))}
                </select>
                {selectedGov ? (
                  <span className="field__hint">
                    التوصيل إلى {selectedGov.name} خلال ٢–٤ أيام عمل
                  </span>
                ) : null}
              </label>
              <div className="field">
                <span className="field__label">الشحن</span>
                <div
                  className="input"
                  style={{ display: 'flex', alignItems: 'center', background: 'var(--sand)', borderColor: 'transparent' }}
                >
                  <span className="num">
                    {quote ? (quote.shippingCents === 0 ? 'مجاني' : money(quote.shippingCents)) : '…'}
                  </span>
                </div>
                <span className="field__hint">
                  {quote?.freeShipping ? 'تجاوزت حد الشحن المجاني' : `الشحن مجاني فوق ${money(90000)}`}
                </span>
              </div>
              <label className="field" style={{ gridColumn: '1 / -1' }}>
                <span className="field__label">
                  العنوان بالتفصيل <span>*</span>
                </span>
                <textarea
                  className="textarea"
                  value={form.address}
                  onChange={set('address')}
                  aria-invalid={Boolean(errors.address)}
                  placeholder="الشارع، رقم العمارة، الدور، الشقة، وأقرب علامة مميزة"
                />
                {errors.address ? (
                  <span className="field__error">{errors.address}</span>
                ) : (
                  <span className="field__hint">كلما كان العنوان أوضح، وصل الطلب أسرع</span>
                )}
              </label>
              <label className="field" style={{ gridColumn: '1 / -1' }}>
                <span className="field__label">ملاحظات للمندوب (اختياري)</span>
                <input
                  className="input"
                  value={form.notes}
                  onChange={set('notes')}
                  placeholder="مثال: اتصل قبل الوصول بعشر دقائق"
                />
              </label>
            </div>
          </section>

          <section className="form-block">
            <h2 className="form-block__title">
              <span>٣</span> طريقة الدفع
            </h2>
            <div className="pay-option">
              <span className="pay-option__dot" aria-hidden="true" />
              <div className="pay-option__body">
                <b>الدفع عند الاستلام</b>
                <small>
                  الطريقة الوحيدة المتاحة. تُدفع قيمة الطلب للمندوب عند التسليم. لا تُطلب أي بيانات
                  بطاقة، ولا توجد مدفوعات إلكترونية في هذا المتجر.
                </small>
              </div>
            </div>
            <div className="alert alert--info">
              <IconLock size={16} />
              هذا مشروع عرض أعمال: الطلب يُسجَّل في قاعدة بيانات المتجر، لكن لا تُخصم أي أموال.
            </div>
          </section>
        </div>

        <aside className="summary">
          <h2 className="summary__title">طلبك</h2>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {pricedLines.map((line) => (
              <div key={`${line.variantId}-${line.grind ?? ''}`} className="mini-line">
                <span className="mini-line__media">
                  {line.image ? <img src={line.image} alt="" loading="lazy" /> : null}
                  <span className="mini-line__qty num">{line.quantity}</span>
                </span>
                <span className="mini-line__name">
                  {line.name}
                  <small>{[line.variantLabel, line.grind].filter(Boolean).join(' · ')}</small>
                </span>
                <span className="num" style={{ fontSize: '0.85rem' }}>
                  {money(line.lineTotalCents)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ borderBlockStart: '1px solid var(--line)', paddingBlockStart: '0.85rem' }}>
            <div className="summary__row">
              <span>المجموع الفرعي</span>
              <span className="num">{money(quote?.subtotalCents ?? subtotalCents)}</span>
            </div>
            <div className="summary__row">
              <span>الشحن</span>
              <span className="num">
                {quote ? (quote.shippingCents === 0 ? 'مجاني' : money(quote.shippingCents)) : '…'}
              </span>
            </div>
            <div className="summary__row summary__row--total">
              <span>الإجمالي</span>
              <b className="num">{money(quote?.totalCents ?? subtotalCents)}</b>
            </div>
          </div>

          <button type="submit" className="btn btn--brand btn--block btn--lg" disabled={submitting}>
            {submitting ? 'جارٍ تأكيد الطلب…' : 'تأكيد الطلب'}
            {!submitting ? <IconArrow size={18} className="btn__icon" /> : null}
          </button>

          <div className="stack" style={{ gap: '0.4rem', fontSize: '0.76rem', color: 'var(--muted)' }}>
            <span>
              <IconTruck size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> يُسلَّم خلال
              ٢–٤ أيام عمل
            </span>
            <span>
              <IconLock size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> بياناتك تُستخدم
              لهذا الطلب فقط
            </span>
          </div>
        </aside>
      </form>
    </>
  );
}
