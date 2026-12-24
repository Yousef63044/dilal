import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { IconSearch } from '../components/Icons.jsx';

const SORTS = [
  { value: 'featured', label: 'المختار أولًا' },
  { value: 'newest', label: 'الأحدث' },
  { value: 'price-asc', label: 'السعر: من الأقل' },
  { value: 'price-desc', label: 'السعر: من الأعلى' },
  { value: 'rating', label: 'الأعلى تقييمًا' },
];

const TITLES = {
  beans: 'حبوب البن',
  arabic: 'قهوة عربية',
  gear: 'أدوات التحضير',
  cups: 'أكواب وفناجين',
};

function CardSkeleton() {
  return (
    <div className="card">
      <div className="skeleton card__media" />
      <div className="stack" style={{ gap: '0.4rem' }}>
        <div className="skeleton" style={{ blockSize: '1rem', inlineSize: '70%' }} />
        <div className="skeleton" style={{ blockSize: '0.75rem', inlineSize: '45%' }} />
      </div>
    </div>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const query = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'featured';
  const page = Number(params.get('page') ?? 1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState(query);

  useEffect(() => {
    setSearchDraft(query);
  }, [query]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .products({ category, q: query, sort, page, limit: 12 })
      .then((result) => {
        if (alive) {
          setData(result);
          setLoading(false);
        }
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, query, sort, page]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (!value) next.delete(key);
      else next.set(key, value);
    });
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const heading = useMemo(() => {
    if (query) return `نتائج البحث عن «${query}»`;
    if (category && TITLES[category]) return TITLES[category];
    return 'كل المنتجات';
  }, [query, category]);

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <>
      <div className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="مسار التصفح">
            <Link to="/">الرئيسية</Link>
            <span className="breadcrumb__sep">/</span>
            <span>{category ? TITLES[category] ?? 'المتجر' : 'المتجر'}</span>
          </nav>
          <h1 style={{ marginBlockStart: '0.5rem' }}>{heading}</h1>
          <p className="lede">
            {category === 'beans' && 'حبوب محمصة هذا الأسبوع، مع تاريخ التحميص على كل كيس.'}
            {category === 'arabic' && 'خلطات الهيل والزعفران بمقادير ثابتة كل مرة.'}
            {category === 'gear' && 'أدوات نستخدمها في المحمصة ونوصي بها.'}
            {category === 'cups' && 'سيراميك من ورشة صغيرة في الفسطاط.'}
            {!category && 'قهوة وأدوات وأكواب، كلها مختارة في المحمصة.'}
          </p>
        </div>
      </div>

      <div className="shell">
        <div className="shop-toolbar">
          <div className="shop-toolbar__row">
            <form
              className="shop-search"
              onSubmit={(event) => {
                event.preventDefault();
                update({ q: searchDraft.trim() });
              }}
              role="search"
            >
              <IconSearch size={16} />
              <input
                type="search"
                placeholder="ابحث بالاسم أو النوتة أو بلد المنشأ…"
                aria-label="البحث في المنتجات"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
              />
            </form>
            <label className="row" style={{ gap: '0.5rem' }}>
              <span className="muted" style={{ fontSize: '0.8rem' }}>
                ترتيب
              </span>
              <select
                className="sort-select"
                value={sort}
                onChange={(event) => update({ sort: event.target.value })}
                aria-label="ترتيب المنتجات"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="chip-row" role="group" aria-label="تصفية حسب القسم">
            <button
              type="button"
              className="chip"
              aria-pressed={!category}
              onClick={() => update({ category: '' })}
            >
              الكل
              <span className="chip__count num">{data?.facets?.categories.reduce((n, c) => n + c.count, 0) ?? ''}</span>
            </button>
            {(data?.facets?.categories ?? []).map((facet) => (
              <button
                key={facet.slug}
                type="button"
                className="chip"
                aria-pressed={category === facet.slug}
                onClick={() => update({ category: facet.slug })}
              >
                {facet.name}
                <span className="chip__count num">{facet.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="shop-toolbar__row" style={{ marginBlockEnd: '1.25rem' }}>
          <span className="shop-toolbar__count num">
            {loading ? 'جارٍ التحميل…' : `${total} منتج`}
            {query ? ` · «${query}»` : ''}
          </span>
          {query || category ? (
            <button type="button" className="link-arrow" onClick={() => setParams({}, { replace: true })}>
              مسح الفلاتر
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="product-grid product-grid--4">
            {Array.from({ length: 8 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : total === 0 ? (
          <div className="empty">
            <IconSearch size={40} />
            <h3>مفيش نتائج مطابقة</h3>
            <p>جرّب كلمة أبسط، أو ابحث باسم النوتة مثل «شوكولاتة» أو «هيل».</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setParams({}, { replace: true })}>
              عرض كل المنتجات
            </button>
          </div>
        ) : (
          <>
            <div className="product-grid product-grid--4">
              {data.items.map((product, index) => (
                <ProductCard key={product.slug} product={product} priority={index < 4} />
              ))}
            </div>

            {totalPages > 1 ? (
              <nav className="pagination" aria-label="ترقيم الصفحات">
                <button
                  type="button"
                  className="pagination__btn"
                  disabled={page <= 1}
                  onClick={() => update({ page: page - 1 })}
                  aria-label="الصفحة السابقة"
                >
                  →
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="pagination__btn num"
                    aria-current={n === page ? 'page' : undefined}
                    onClick={() => update({ page: n })}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  className="pagination__btn"
                  disabled={page >= totalPages}
                  onClick={() => update({ page: page + 1 })}
                  aria-label="الصفحة التالية"
                >
                  ←
                </button>
              </nav>
            ) : null}
          </>
        )}
      </div>

      <div style={{ blockSize: '4rem' }} />
    </>
  );
}
