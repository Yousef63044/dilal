import { Link } from 'react-router-dom';
import { money } from '../lib/format.js';
import { useCart } from '../lib/cart.jsx';
import { IconBag } from './Icons.jsx';

export function ProductCard({ product, priority = false }) {
  const { add } = useCart();

  const addDefault = (event) => {
    event.preventDefault();
    event.stopPropagation();
    add(
      product,
      { id: product.defaultVariantId, label: '', priceCents: product.priceCents },
      product.grinds?.[0] ?? null,
      1
    );
  };

  return (
    <article className="card">
      <Link to={`/product/${product.slug}`} className="card__media" aria-label={product.name}>
        <img
          src={product.imageThumb || product.image}
          alt={product.name}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          width="600"
          height="750"
        />
        <span className="card__badges">
          {product.isOnSale ? <span className="badge badge--brand">عرض</span> : null}
          {product.lowStock ? <span className="badge badge--warn">آخر الكميات</span> : null}
          {!product.inStock ? <span className="badge badge--info">نفدت الكمية</span> : null}
        </span>
        {product.inStock && product.defaultVariantId ? (
          <span className="card__quick">
            <button type="button" className="btn btn--sm" onClick={addDefault}>
              <IconBag size={16} />
              أضف للسلة
            </button>
          </span>
        ) : null}
      </Link>

      <div className="card__body">
        <Link to={`/product/${product.slug}`}>
          <h3 className="card__name">{product.name}</h3>
        </Link>
        <p className="card__meta">{product.subtitle || product.category.name}</p>
        <div className="card__foot">
          <span className="price">{money(product.priceCents)}</span>
          {product.compareAtCents ? (
            <span className="price price--was">{money(product.compareAtCents)}</span>
          ) : null}
          {!product.compareAtCents && product.maxPriceCents > product.priceCents ? (
            <span className="card__meta">حتى {money(product.maxPriceCents)}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
