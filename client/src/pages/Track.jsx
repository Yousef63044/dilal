import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { IconArrow } from '../components/Icons.jsx';

export default function Track() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const number = orderNumber.trim().toUpperCase();
      await api.order(number, phone.trim());
      navigate(`/order/${number}`, { state: { phone: phone.trim() } });
    } catch (err) {
      setError(err.message || 'لم نجد طلبًا بهذه البيانات');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="shell" style={{ maxInlineSize: '560px', paddingBlock: 'clamp(2.5rem, 8vw, 5rem)' }}>
      <span className="eyebrow">تتبّع الطلب</span>
      <h1 style={{ marginBlock: '0.6rem 0.5rem' }}>وين وصل طلبك؟</h1>
      <p className="lede" style={{ marginBlockEnd: '1.75rem' }}>
        أدخل رقم الطلب (يبدأ بـ DL) ورقم الموبايل الذي استخدمته. رقم الطلب موجود في رسالة التأكيد.
      </p>

      <form className="stack" style={{ gap: '0.85rem' }} onSubmit={submit}>
        <label className="field">
          <span className="field__label">رقم الطلب</span>
          <input
            className="input num"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="DL-2612-0101"
            dir="ltr"
            style={{ textAlign: 'right' }}
            required
          />
        </label>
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
            required
          />
        </label>
        {error ? <div className="alert alert--error">{error}</div> : null}
        <button type="submit" className="btn btn--brand" disabled={loading}>
          {loading ? 'جارٍ البحث…' : 'اعرض الطلب'}
          <IconArrow size={16} className="btn__icon" />
        </button>
        <p className="muted" style={{ fontSize: '0.8rem' }}>
          جرّب طلبًا من البيانات التجريبية: <span className="num" dir="ltr">DL-2612-0101</span> مع
          الموبايل <span className="num" dir="ltr">01012345678</span>
        </p>
        <Link to="/shop" className="link-arrow">
          العودة للمتجر
        </Link>
      </form>
    </div>
  );
}
