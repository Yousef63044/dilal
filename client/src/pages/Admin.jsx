import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { STATUS, dateLong, dateTime, money } from '../lib/format.js';
import { useToast } from '../components/Toast.jsx';
import { DallahMark } from '../components/Logo.jsx';
import { IconArrow, IconCheck, IconLock } from '../components/Icons.jsx';

const TABS = [
  { value: '', label: 'الكل' },
  { value: 'pending', label: 'بانتظار التأكيد' },
  { value: 'confirmed', label: 'مؤكدة' },
  { value: 'packed', label: 'قيد التجهيز' },
  { value: 'shipped', label: 'مشحونة' },
  { value: 'delivered', label: 'تم التوصيل' },
  { value: 'canceled', label: 'ملغية' },
];

function StatusBadge({ status }) {
  const meta = STATUS[status] ?? { label: status, tone: 'info' };
  return <span className={`badge badge--${meta.tone}`}>{meta.label}</span>;
}

function Login({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.admin.login(password);
      onSuccess();
    } catch (err) {
      setError(err.message || 'كلمة المرور غير صحيحة');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login__card" onSubmit={submit}>
        <DallahMark className="admin-login__mark" title="دِلَال" />
        <div>
          <h1 style={{ fontSize: '1.6rem' }}>لوحة إدارة دِلَال</h1>
          <p className="muted" style={{ fontSize: '0.86rem' }}>
            هذه اللوحة خاصة بالمحمصة: متابعة الطلبات وتحديث حالتها.
          </p>
        </div>
        <label className="field">
          <span className="field__label">كلمة المرور</span>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            autoFocus
          />
        </label>
        {error ? <div className="alert alert--error">{error}</div> : null}
        <button type="submit" className="btn btn--brand btn--block" disabled={busy}>
          {busy ? 'جارٍ الدخول…' : 'دخول'}
          <IconLock size={16} className="btn__icon" />
        </button>
        <p className="muted" style={{ fontSize: '0.74rem', lineHeight: 1.7 }}>
          كلمة المرور الافتراضية في النسخة التجريبية: <code>dilal-admin</code> — تُضبط من متغيّر
          البيئة <code>ADMIN_PASSWORD</code>.
        </p>
        <Link to="/" className="link-arrow" style={{ justifyContent: 'center' }}>
          العودة للمتجر
        </Link>
      </form>
    </div>
  );
}

function Sparkline({ days }) {
  const max = Math.max(1, ...days.map((d) => d.orders));
  const series = days.slice(-14);
  return (
    <div>
      <div className="spark">
        {series.map((day) => (
          <span
            key={day.day}
            className={`spark__bar ${day.orders === max ? 'is-peak' : ''} ${day.orders === 0 ? 'is-zero' : ''}`}
            style={{ blockSize: `${Math.max(6, (day.orders / max) * 100)}%` }}
            title={`${day.day}: ${day.orders} طلب`}
          />
        ))}
      </div>
      <div className="spark__labels">
        <span>قبل ١٤ يوم</span>
        <span>اليوم</span>
      </div>
    </div>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    api.admin.orders({ status, q: query, page, limit: 12 }).then(setData).catch(() => {});
    api.admin.stats().then(setStats).catch(() => {});
  }, [status, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="shell admin-main">
      <div className="spread" style={{ marginBlockEnd: '1.25rem' }}>
        <div>
          <h1 style={{ fontSize: '1.7rem' }}>الطلبات</h1>
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            كل طلب يدخل بحالة «بانتظار التأكيد». أكّده بعد الاتصال بالعميل.
          </p>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={load}>
          تحديث
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat__k">إجمالي المبيعات</span>
          <span className="stat__v num">{stats ? money(stats.revenueCents) : '—'}</span>
          <span className="stat__sub">بدون الطلبات الملغية</span>
        </div>
        <div className="stat">
          <span className="stat__k">طلبات مفتوحة</span>
          <span className="stat__v num">{stats?.openOrders ?? '—'}</span>
          <span className="stat__sub">تحتاج متابعة</span>
        </div>
        <div className="stat">
          <span className="stat__k">طلبات اليوم</span>
          <span className="stat__v num">{stats?.todayOrders ?? '—'}</span>
          <span className="stat__sub">{stats ? money(stats.todayRevenueCents) : ''}</span>
        </div>
        <div className="stat">
          <span className="stat__k">متوسط الطلب</span>
          <span className="stat__v num">{stats ? money(stats.averageOrderCents) : '—'}</span>
          <span className="stat__sub">آخر ١٤ يومًا</span>
        </div>
      </div>

      {stats ? (
        <div className="panel" style={{ marginBlockEnd: '1.5rem' }}>
          <div className="spread">
            <h2 className="panel__title">الطلبات آخر ١٤ يومًا</h2>
            <span className="muted" style={{ fontSize: '0.78rem' }}>
              {stats.days.reduce((n, d) => n + d.orders, 0)} طلب
            </span>
          </div>
          <Sparkline days={stats.days} />
        </div>
      ) : null}

      <div className="admin-tabs" role="tablist" aria-label="تصفية الحالة">
        {TABS.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            role="tab"
            aria-selected={status === tab.value}
            className="chip"
            aria-pressed={status === tab.value}
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
          >
            {tab.label}
            {data?.counts?.[tab.value] ? <span className="chip__count num">{data.counts[tab.value]}</span> : null}
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search"
          type="search"
          placeholder="ابحث برقم الطلب أو الاسم أو الموبايل…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
        />
        <span className="muted" style={{ fontSize: '0.82rem' }}>
          {data ? `${data.total} طلب` : '…'}
        </span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>الطلب</th>
              <th>العميل</th>
              <th>المحافظة</th>
              <th>التاريخ</th>
              <th>الإجمالي</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {(data?.orders ?? []).map((order) => (
              <tr key={order.orderNumber}>
                <td data-label="الطلب">
                  <Link to={`/admin/orders/${order.orderNumber}`} className="data-table__link num" dir="ltr">
                    {order.orderNumber}
                  </Link>
                </td>
                <td data-label="العميل">
                  {order.customer.name}
                  <div className="muted num" style={{ fontSize: '0.74rem' }} dir="ltr">
                    {order.customer.phone}
                  </div>
                </td>
                <td data-label="المحافظة">{order.governorate.name}</td>
                <td data-label="التاريخ" className="num" style={{ fontSize: '0.8rem' }}>
                  {dateLong(order.createdAt)}
                </td>
                <td data-label="الإجمالي" className="data-table__num">
                  {money(order.totalCents)}
                </td>
                <td data-label="الحالة">
                  <StatusBadge status={order.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.orders.length === 0 ? (
          <div className="empty" style={{ paddingBlock: '2.5rem' }}>
            <p>لا توجد طلبات بهذه الحالة.</p>
          </div>
        ) : null}
      </div>

      {data && data.totalPages > 1 ? (
        <nav className="pagination" aria-label="ترقيم الصفحات">
          <button
            type="button"
            className="pagination__btn"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            →
          </button>
          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className="pagination__btn num"
              aria-current={n === page ? 'page' : undefined}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="pagination__btn"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
          >
            ←
          </button>
        </nav>
      ) : null}
    </div>
  );
}

function OrderAdmin() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [order, setOrder] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin
      .order(orderNumber)
      .then((data) => setOrder(data.order))
      .catch((err) => setError(err.message));
  }, [orderNumber]);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      const data = await api.admin.updateStatus(orderNumber, status, note);
      setOrder(data.order);
      setNote('');
      push(`تم تحديث الحالة إلى «${STATUS[status].label}»`);
    } catch (err) {
      push(err.message || 'تعذّر التحديث', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="shell admin-main">
        <div className="alert alert--error">{error}</div>
        <Link to="/admin" className="link-arrow" style={{ marginBlockStart: '1rem' }}>
          <IconArrow size={16} /> العودة للطلبات
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="shell admin-main">
        <div className="skeleton" style={{ blockSize: '12rem', borderRadius: '10px' }} />
      </div>
    );
  }

  return (
    <div className="shell admin-main">
      <div className="spread" style={{ marginBlockEnd: '1.25rem' }}>
        <div>
          <Link to="/admin" className="link-arrow" style={{ marginBlockEnd: '0.4rem' }}>
            <IconArrow size={15} /> كل الطلبات
          </Link>
          <h1 style={{ fontSize: '1.7rem' }} className="num" dir="ltr">
            {order.orderNumber}
          </h1>
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            {dateLong(order.createdAt)} · {order.itemCount} قطعة · {money(order.totalCents)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="admin-detail__grid">
        <div className="stack" style={{ gap: '1.25rem' }}>
          <section className="panel">
            <h2 className="panel__title">المنتجات</h2>
            <div className="stack" style={{ gap: '0.75rem' }}>
              {order.items.map((item) => (
                <div key={item.id} className="mini-line">
                  <span className="mini-line__media">
                    {item.image ? <img src={item.image} alt="" /> : null}
                    <span className="mini-line__qty num">{item.quantity}</span>
                  </span>
                  <span className="mini-line__name">
                    {item.name}
                    <small>{[item.variantLabel, item.grind].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="num" style={{ fontSize: '0.85rem' }}>
                    {money(item.lineTotalCents)}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ borderBlockStart: '1px solid var(--line)', paddingBlockStart: '0.75rem' }}>
              <div className="summary__row">
                <span>المجموع الفرعي</span>
                <span className="num">{money(order.subtotalCents)}</span>
              </div>
              <div className="summary__row">
                <span>الشحن</span>
                <span className="num">{order.shippingCents === 0 ? 'مجاني' : money(order.shippingCents)}</span>
              </div>
              <div className="summary__row summary__row--total">
                <span>الإجمالي</span>
                <b className="num">{money(order.totalCents)}</b>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel__title">سجل الحالات</h2>
            <div className="timeline">
              {order.events.map((event, index) => (
                <div key={`${event.status}-${index}`} className="timeline__item is-done">
                  <span className="timeline__dot">
                    <IconCheck />
                  </span>
                  <div>
                    <div className="timeline__title">{STATUS[event.status]?.label ?? event.status}</div>
                    <div className="timeline__meta">
                      {dateTime(event.created_at)} · {event.actor === 'admin' ? 'الإدارة' : 'العميل'}
                      {event.note ? ` — ${event.note}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="stack" style={{ gap: '1.25rem' }}>
          <section className="panel">
            <h2 className="panel__title">بيانات العميل</h2>
            <div className="detail-list">
              <div className="detail-list__row">
                <span>الاسم</span>
                <span>{order.customer.name}</span>
              </div>
              <div className="detail-list__row">
                <span>الموبايل</span>
                <a href={`tel:${order.customer.phone}`} className="num" dir="ltr">
                  {order.customer.phone}
                </a>
              </div>
              {order.customer.email ? (
                <div className="detail-list__row">
                  <span>البريد</span>
                  <span dir="ltr">{order.customer.email}</span>
                </div>
              ) : null}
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
            <h2 className="panel__title">تحديث الحالة</h2>
            <div className="status-actions">
              {['confirmed', 'packed', 'shipped', 'delivered', 'canceled'].map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`chip ${order.status === status ? 'is-active' : ''}`}
                  disabled={busy}
                  onClick={() => setStatus(status)}
                >
                  {STATUS[status].label}
                </button>
              ))}
            </div>
            <label className="field">
              <span className="field__label">ملاحظة (اختياري)</span>
              <input
                className="input"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="مثال: تم التأكيد هاتفيًا"
              />
            </label>
            <p className="muted" style={{ fontSize: '0.74rem' }}>
              إلغاء الطلب يعيد الكميات إلى المخزون تلقائيًا.
            </p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('/admin')}>
              رجوع للقائمة
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(null);

  const check = useCallback(() => {
    api.admin
      .session()
      .then((data) => setAuthed(data.authenticated))
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const logout = async () => {
    await api.admin.logout().catch(() => {});
    setAuthed(false);
  };

  if (authed === null) {
    return (
      <div className="admin-login">
        <div className="skeleton" style={{ inlineSize: '320px', blockSize: '260px', borderRadius: '18px' }} />
      </div>
    );
  }

  if (!authed) {
    return <Login onSuccess={() => setAuthed(true)} />;
  }

  return (
    <div className="admin">
      <div className="admin-bar">
        <div className="shell admin-bar__inner">
          <div className="admin-bar__brand">
            <DallahMark className="brand__mark" />
            <span>
              دِلَال <small>ADMIN</small>
            </span>
          </div>
          <div className="admin-bar__actions">
            <Link to="/" className="btn btn--ghost btn--sm">
              عرض المتجر
            </Link>
            <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>
              خروج
            </button>
          </div>
        </div>
      </div>

      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="orders/:orderNumber" element={<OrderAdmin />} />
      </Routes>
    </div>
  );
}
