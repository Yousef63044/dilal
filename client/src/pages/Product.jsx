import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { money } from '../lib/format.js';
import { useToast } from '../components/Toast.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { Rating } from '../components/Rating.jsx';
import { RoastMeter } from '../components/RoastMeter.jsx';
import { Stepper } from '../components/Stepper.jsx';
import {
  IconArrow,
  IconBox,
  IconChevronDown,
  IconFlame,
  IconRefresh,
  IconTruck,
} from '../components/Icons.jsx';

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="accordion__item">
      <button
        type="button"
        className="accordion__trigger"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {title}
        <IconChevronDown />
      </button>
      <div className={`accordion__panel ${open ? 'is-open' : ''}`}>
        <div className="accordion__inner">
          <div className="accordion__content">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function Product() {
  const { slug } = useParams();
  const { add } = useCart();
  const { push } = useToast();

  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const [variantId, setVariantId] = useState(null);
  const [grind, setGrind] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [showBuyBar, setShowBuyBar] = useState(false);
  const buyRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setProduct(null);
    setError(null);
    api
      .product(slug)
      .then((data) => {
        if (!alive) return;
        const p = data.product;
        setProduct(p);
        const preferred = p.variants.find((v) => v.isDefault && v.inStock) ?? p.variants.find((v) => v.inStock) ?? p.variants[0];
        setVariantId(preferred?.id ?? null);
        setGrind(p.grinds?.[0] ?? null);
        setQuantity(1);
        setActiveImage(0);
      })
      .catch((err) => alive && setError(err));
    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product || !('IntersectionObserver' in window)) return undefined;
    const node = buyRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setShowBuyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [product]);

  const variant = useMemo(
    () => product?.variants.find((v) => v.id === variantId) ?? null,
    [product, variantId]
  );

  if (error) {
    return (
      <div className="shell">
        <div className="empty">
          <h2>المنتج غير موجود</h2>
          <p>قد يكون الرابط قديمًا أو المنتج أُزيل من المتجر.</p>
          <Link to="/shop" className="btn btn--brand btn--sm">
            العودة للمتجر
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="shell product">
        <div className="skeleton" style={{ aspectRatio: '4 / 5', borderRadius: '10px' }} />
        <div className="stack" style={{ gap: '0.75rem' }}>
          <div className="skeleton" style={{ blockSize: '2rem', inlineSize: '70%' }} />
          <div className="skeleton" style={{ blockSize: '1rem', inlineSize: '40%' }} />
          <div className="skeleton" style={{ blockSize: '6rem' }} />
        </div>
      </div>
    );
  }

  const price = variant?.priceCents ?? product.priceCents;
  const canBuy = Boolean(variant && variant.stock > 0);

  const addToCart = () => {
    if (!canBuy) return;
    add(product, { id: variant.id, label: variant.label, priceCents: variant.priceCents }, grind, quantity);
  };

  return (
    <>
      <div className="shell">
        <nav className="breadcrumb" aria-label="مسار التصفح" style={{ paddingBlock: '1rem' }}>
          <Link to="/">الرئيسية</Link>
          <span className="breadcrumb__sep">/</span>
          <Link to={`/shop?category=${product.category.slug}`}>{product.category.name}</Link>
          <span className="breadcrumb__sep">/</span>
          <span>{product.name}</span>
        </nav>

        <div className="product">
          <div className="gallery">
            <div className="gallery__main">
              <img
                key={product.images[activeImage]?.path}
                src={product.images[activeImage]?.path}
                alt={product.images[activeImage]?.alt || product.name}
              />
            </div>
            {product.images.length > 1 ? (
              <div className="gallery__thumbs" role="tablist" aria-label="صور المنتج">
                {product.images.map((image, index) => (
                  <button
                    key={image.path}
                    type="button"
                    role="tab"
                    aria-selected={index === activeImage}
                    className={`gallery__thumb ${index === activeImage ? 'is-active' : ''}`}
                    onClick={() => setActiveImage(index)}
                  >
                    <img src={image.thumb || image.path} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="product__info">
            <div className="row" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
              {product.isOnSale ? <span className="badge badge--brand">عرض</span> : null}
              {product.lowStock ? <span className="badge badge--warn">آخر الكميات</span> : null}
              <Rating value={product.rating} count={product.ratingCount} />
            </div>

            <div>
              <h1 className="product__title">{product.name}</h1>
              <p className="product__subtitle">{product.subtitle}</p>
            </div>

            <div className="product__price">
              <span className="price num">{money(price)}</span>
              {product.compareAtCents && product.compareAtCents > price ? (
                <span className="price price--was num">{money(product.compareAtCents)}</span>
              ) : null}

            </div>

            <p className="product__desc">{product.description}</p>

            {product.tastingNotes?.length ? (
              <div className="notes-row">
                {product.tastingNotes.map((note) => (
                  <span key={note} className="note-pill">
                    {note}
                  </span>
                ))}
              </div>
            ) : null}

            {product.variants.length > 1 ? (
              <div className="option-group">
                <span className="option-group__label">
                  الحجم <span>اختر وزن الكيس</span>
                </span>
                <div className="option-pills">
                  {product.variants.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="option-pill"
                      aria-pressed={option.id === variantId}
                      disabled={!option.inStock}
                      onClick={() => setVariantId(option.id)}
                    >
                      {option.label}
                      <small className="num">{money(option.priceCents)}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {product.grinds?.length ? (
              <div className="option-group">
                <span className="option-group__label">
                  الطحن <span>مجاني، حسب طريقة تحضيرك</span>
                </span>
                <div className="option-pills">
                  {product.grinds.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="option-pill"
                      aria-pressed={option === grind}
                      onClick={() => setGrind(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="stock-note">
              <span
                className={`stock-dot ${!canBuy ? 'stock-dot--out' : product.lowStock ? 'stock-dot--low' : ''}`}
              />
              {!canBuy
                ? 'نفدت الكمية حاليًا'
                : product.lowStock
                  ? `باقي ${variant?.stock} فقط في المخزن`
                  : 'متوفر — يُشحن خلال ٢٤ ساعة'}
            </div>

            <div className="buy-row" ref={buyRef}>
              <Stepper value={quantity} onChange={setQuantity} max={10} />
              <button type="button" className="btn btn--brand btn--lg" onClick={addToCart} disabled={!canBuy}>
                أضف للسلة — {money(price * quantity)}
              </button>
            </div>

            <div className="ship-note">
              <div>
                <IconTruck />
                شحن مجاني للطلبات فوق ٩٠٠ ج.م · ٤٥ ج.م داخل القاهرة والجيزة
              </div>
              <div>
                <IconBox />
                الدفع عند الاستلام — لا توجد مدفوعات إلكترونية في هذا المتجر
              </div>
              <div>
                <IconRefresh />
                استبدال خلال ٧ أيام إذا لم يُفتح الكيس
              </div>
            </div>

            {(product.origin || product.process || product.altitude || product.roastLevel) && (
              <div className="spec-grid">
                {product.origin ? (
                  <div className="spec">
                    <span className="spec__k">المنشأ</span>
                    <span className="spec__v">{product.origin}</span>
                  </div>
                ) : null}
                {product.process ? (
                  <div className="spec">
                    <span className="spec__k">المعالجة</span>
                    <span className="spec__v">{product.process}</span>
                  </div>
                ) : null}
                {product.altitude ? (
                  <div className="spec">
                    <span className="spec__k">الارتفاع</span>
                    <span className="spec__v num">{product.altitude}</span>
                  </div>
                ) : null}
                {product.roastLevel ? (
                  <div className="spec">
                    <span className="spec__k">درجة التحميص</span>
                    <span className="spec__v">
                      <RoastMeter level={product.roastLevel} />
                    </span>
                  </div>
                ) : null}
              </div>
            )}

            <div className="accordion">
              <Accordion title="قصة المنتج" defaultOpen>
                {product.story}
              </Accordion>
              {product.brewRecipe ? (
                <Accordion title="وصفة التحضير">
                  <div className="recipe-table">
                    {Object.entries(product.brewRecipe).map(([key, value]) => (
                      <div key={key}>
                        <span>
                          {{
                            dose: 'القهوة',
                            water: 'الماء',
                            temp: 'الحرارة',
                            time: 'الوقت',
                            grind: 'الطحن',
                          }[key] ?? key}
                        </span>
                        <b>{value}</b>
                      </div>
                    ))}
                  </div>
                  <p style={{ marginBlockStart: '0.75rem' }}>
                    ابدأ بهذه المقادير ثم عدّل الطحن وحده: أنعم = أبطأ، أخشن = أسرع.
                  </p>
                </Accordion>
              ) : null}
              <Accordion title="الشحن والإرجاع">
                نشحن لكل محافظات مصر. القاهرة والجيزة ٤٥ ج.م، الإسكندرية ٥٥ ج.م، الدلتا ٦٠ ج.م،
                الصعيد ٧٥ ج.م، والمحافظات النائية ٩٥ ج.م. الشحن مجاني فوق ٩٠٠ ج.م. يمكنك الاستبدال
                خلال ٧ أيام إذا كان الكيس مغلقًا.
              </Accordion>
            </div>
          </div>
        </div>

        {product.related?.length ? (
          <section className="section">
            <div className="section-head">
              <span className="eyebrow">قد يعجبك أيضًا</span>
              <h2>من نفس القسم</h2>
            </div>
            <div className="product-grid product-grid--4">
              {product.related.map((item) => (
                <ProductCard key={item.slug} product={item} priority />
              ))}
            </div>
          </section>
        ) : (
          <div style={{ blockSize: '4rem' }} />
        )}
      </div>

      <div className={`buy-bar ${showBuyBar ? 'is-visible' : ''}`}>
        <div className="buy-bar__price">
          <b className="num">{money(price)}</b>
          <small>{[variant?.label, grind].filter(Boolean).join(' · ')}</small>
        </div>
        <button type="button" className="btn btn--brand" onClick={addToCart} disabled={!canBuy}>
          أضف للسلة
          <IconArrow size={16} className="btn__icon" />
        </button>
      </div>
    </>
  );
}
