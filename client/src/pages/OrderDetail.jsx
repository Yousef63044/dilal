import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { STATUS, STATUS_FLOW, dateLong, dateTime, money } from '../lib/format.js';
import { IconCheck, IconClock, IconLock, IconPin, IconTruck } from '../components/Icons.jsx';

function Timeline({ order }) {
  if (order.status === 'canceled') {
    return (
      <div className="timeline">
        <div className="timeline__item is-current">
          <span className="timeline__dot">
            <IconCheck />
          </span>
          <div>
            <div className="timeline__title">تم إلغاء الطلب</div>
            <div className="timeline__meta">
              {order.events?.at(-1)?.note || 'تواصل معنا لو حصل خطأ في الإلغاء'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = STATUS[order.status]?.step ?? 0;
  return (
    <div className="timeline">
      {STATUS_FLOW.map((status, index) => {
        const event = order.events?.find((e) => e.status === status);
        const done = index < currentStep;
        const current = index === currentStep;
        return (
          <div
            key={status}
            className={`timeline__item ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
          >
            <span className="timeline__dot">{done ? <IconCheck /> : <span className="num" style={{ fontSize: '0.6rem' }}>{index + 1}</span>}</span>
            <div>
              <div className="timeline__title">{STATUS[status].label}</div>
              <div className="timeline__meta">
                {event ? dateTime(event.created_at) : current ? 'قيد التنفيذ' : 'لم يبدأ بعد'}
                {event?.note ? ` — ${event.note}` : ''}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function OrderDetail() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const seeded = location.state?.order;
  const [order, setOrder] = useState(seeded ?? null);
  const [phone, setPhone] = useState(location.state?.phone ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (seeded && seeded.orderNumber === orderNumber) {
      setOrder(seeded);
    }
  }, [seeded, orderNumber]);

  const lookup = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.order(orderNumber, phone);
      setOrder(data.order);
    } catch (err) {
      setError(err.message || 'تعذّر العثور على الطلب');
    } finally {
      setLoading(false);
    }
  };

  if (!order) {
    return (
      <div className="shell" style={{ maxInlineSize: '560px', paddingBlock: 'clamp(2.5rem, 8vw, 5rem)' }}>
        <span className="eyebrow">تتبّع الطلب</span>
        <h1 style={{ marginBlock: '0.6rem 0.5rem' }}>أدخل رقم الموبايل للتأكيد</h1>
        <p className="lede" style={{ marginBlockEnd: '1.5rem' }}>
          رقم الطلب <b className="num" dir="ltr">{orderNumber}</b>. نطلب رقم الموبايل الذي استُخدم في
          الطلب حتى لا يستطيع أحد قراءة عنوانك من رقم الطلب وحده.
        </p>
        <form className="stack" style={{ gap: '0.75rem' }} onSubmit={lookup}>
          <label className="field">
            <span className="field__label">رقم الموبايل</span>
            <input
              className="input num"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="01012345678"
              inputMode="tel"
              dir="ltr"
              style={{ textAlign: 'right' }}
            />
          </label>
          {error ? <div className="alert alert--error">{error}</div> : null}
          <button type="submit" className="btn btn--brand" disabled={loading}>
            {loading ? 'جارٍ البحث…' : 'عرض الطلب'}
          </button>
        </form>
      </div>
    );
  }

  const placed = Boolean(location.state?.justPlaced);

  return (
    <>
      <div className="shell">
        <div className="order-hero">
          <span className="order-hero__mark">{placed ? <IconCheck /> : <IconTruck />}</span>
          <span className="eyebrow">{placed ? 'تم استلام طلبك' : 'تفاصيل الطلب'}</span>
          <h1 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>
            {placed ? 'شكرًا، طلبك وصلنا' : `الطلب ${order.orderNumber}`}
          </h1>
          <p className="lede" style={{ textAlign: 'center' }}>
            {placed
              ? 'سنتصل بك على الرقم المسجّل خلال ساعات العمل لتأكيد الطلب وموعد التوصيل.'
              : `تم إنشاء الطلب في ${dateLong(order.createdAt)}`}
          </p>
          <span className="order-number num">{order.orderNumber}</span>
        </div>

        <div className="order-layout">
          <div className="stack" style={{ gap: '1.25rem' }}>
            <section className="panel">
              <h2 className="panel__title">حالة الطلب</h2>
              <Timeline order={order} />
            </section>

            <section className="panel">
              <h2 className="panel__title">المنتجات</h2>
              <div className="stack" style={{ gap: '0.85rem' }}>
                {order.items.map((item) => (
                  <div key={item.id} className="mini-line">
                    <span className="mini-line__media">
                      {item.image ? <img src={item.image} alt="" loading="lazy" /> : null}
                      <span className="mini-line__qty num">{item.quantity}</span>
                    </span>
                    <span className="mini-line__name">
                      <Link to={`/product/${item.productSlug}`} className="link-underline">
                        {item.name}
                      </Link>
                      <small>{[item.variantLabel, item.grind].filter(Boolean).join(' · ')}</small>
                    </span>
                    <span className="num" style={{ fontSize: '0.85rem' }}>
                      {money(item.lineTotalCents)}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ borderBlockStart: '1px solid var(--line)', paddingBlockStart: '0.85rem' }}>
                <div className="summary__row">
                  <span>المجموع الفرعي</span>
                  <span className="num">{money(order.subtotalCents)}</span>
                </div>
                <div className="summary__row">
                  <span>الشحن</span>
                  <span className="num">
                    {order.shippingCents === 0 ? 'مجاني' : money(order.shippingCents)}
                  </span>
                </div>
                <div className="summary__row summary__row--total">
                  <span>الإجمالي</span>
                  <b className="num">{money(order.totalCents)}</b>
                </div>
              </div>
            </section>
          </div>

          <div className="stack" style={{ gap: '1.25rem' }}>
            <section className="panel">
              <h2 className="panel__title">بيانات التوصيل</h2>
              <div className="detail-list">
                <div className="detail-list__row">
                  <span>الاسم</span>
                  <span>{order.customer.name}</span>
                </div>
                <div className="detail-list__row">
                  <span>الموبايل</span>
                  <span className="num" dir="ltr">
                    {order.customer.phone}
                  </span>
                </div>
                <div className="detail-list__row">
                  <span>المحافظة</span>
                  <span>{order.governorate.name}</span>
                </div>
                <div className="detail-list__row">
                  <span>العنوان</span>
                  <span>{order.address}</span>
                </div>
                {order.notes ? (
                  <div className="detail-list__row">
                    <span>ملاحظات</span>
                    <span>{order.notes}</span>
                  </div>
                ) : null}
                <div className="detail-list__row">
                  <span>الدفع</span>
                  <span>عند الاستلام</span>
                </div>
              </div>
            </section>

            <section className="panel">
              <h2 className="panel__title">ماذا بعد؟</h2>
              <div className="stack" style={{ gap: '0.75rem', fontSize: '0.88rem', color: 'var(--muted)' }}>
                <span className="row" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
                  <IconClock size={16} /> نتواصل معك لتأكيد الطلب في مواعيد العمل.
                </span>
                <span className="row" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
                  <IconPin size={16} /> التوصيل خلال ٢–٤ أيام عمل حسب المحافظة.
                </span>
                <span className="row" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
                  <IconLock size={16} /> ادفع للمندوب عند التسليم. لا مدفوعات إلكترونية.
                </span>
              </div>
              <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => window.print()}>
                  طباعة الطلب
                </button>
                <Link to="/shop" className="btn btn--sm">
                  متابعة التسوق
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
