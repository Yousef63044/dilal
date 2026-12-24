import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { IconArrow, IconBox, IconFlame, IconLeaf, IconTruck } from '../components/Icons.jsx';

const RECIPES = [
  {
    title: 'ڤي ٦٠',
    tag: 'الأصفى',
    specs: [
      ['القهوة', '١٥ جم'],
      ['الماء', '٢٥٠ مل'],
      ['الحرارة', '٩٣°م'],
      ['الوقت', '٢:٤٥'],
    ],
    note: 'طحن متوسط ناعم، وسكب على ثلاث مراحل.',
  },
  {
    title: 'الكانكة',
    tag: 'الأسرع',
    specs: [
      ['القهوة', '١٦ جم'],
      ['الماء', '١٥٠ مل'],
      ['الحرارة', 'ماء ساخن مسبقًا'],
      ['الوقت', '٣ دقائق'],
    ],
    note: 'طحن أنعم من الإسبريسو قليلًا، ونار هادئة.',
  },
  {
    title: 'الدلّة',
    tag: 'الأصيل',
    specs: [
      ['القهوة', '٣ ملاعق'],
      ['الماء', '٦٠٠ مل'],
      ['الحرارة', 'غليان هادئ'],
      ['الوقت', '١٠ دقائق'],
    ],
    note: 'طحن ناعم جدًا مع الهيل، وتُصفّى مرتين.',
  },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [email, setEmail] = useState('');
  const { push } = useToast();

  useEffect(() => {
    let alive = true;
    Promise.all([api.products({ featured: 1, limit: 4 }), api.categories()])
      .then(([products, cats]) => {
        if (!alive) return;
        setFeatured(products.items);
        setCategories(cats.categories);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const subscribe = (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      push('اكتب بريدًا إلكترونيًا صحيحًا', 'error');
      return;
    }
    setEmail('');
    push('تم الاشتراك — أول رسالة توصلك الثلاثاء القادم');
  };

  return (
    <>
      <section className="hero">
        <div className="hero__media">
          <img src="/img/editorial/hero.webp" alt="صبّ القهوة في فنجان على طاولة خشبية" fetchPriority="high" />
        </div>
        <div className="shell hero__inner">
          <span className="eyebrow hero__eyebrow">محمصة مختصة · الدقي، الجيزة</span>
          <h1>قهوة تُحمَّص على دفعات صغيرة، وتوصلك خلال ٢٤ ساعة.</h1>
          <p className="hero__sub">
            نشتري الحبوب من مزارع نعرف أصحابها، نحمّصها كل أسبوع في محمصتنا، ونكتب تاريخ التحميص على
            الكيس. لا أكثر ولا أقل.
          </p>
          <div className="hero__cta">
            <Link to="/shop?category=beans" className="btn btn--brand btn--lg">
              تسوّق الحبوب
              <IconArrow size={18} className="btn__icon" />
            </Link>
            <Link to="/about" className="btn btn--on-dark btn--lg">
              قصتنا
            </Link>
          </div>
          <div className="hero__meta">
            <span>
              <IconTruck size={16} /> شحن مجاني فوق ٩٠٠ ج.م
            </span>
            <span>
              <IconFlame size={16} /> تحميص كل ثلاثاء
            </span>
            <span>
              <IconBox size={16} /> الدفع عند الاستلام
            </span>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="shell">
          <div className="section-head" data-reveal>
            <div className="section-head__row">
              <div>
                <span className="eyebrow">أقسام المتجر</span>
                <h2 style={{ marginBlockStart: '0.5rem' }}>ابدأ من حيث تحب</h2>
              </div>
              <Link to="/shop" className="link-arrow">
                كل المنتجات
                <IconArrow size={16} />
              </Link>
            </div>
          </div>
          <div className="cat-grid" data-reveal>
            {categories.map((category) => (
              <Link key={category.slug} to={`/shop?category=${category.slug}`} className="cat-tile">
                <img src={category.image} alt={category.name} loading="lazy" />
                <span className="cat-tile__text">
                  <span className="cat-tile__name">{category.name}</span>
                  <span className="cat-tile__meta">{category.tagline}</span>
                  <span className="cat-tile__count">{category.productCount} منتجات</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="shell">
          <div className="section-head" data-reveal>
            <div className="section-head__row">
              <div>
                <span className="eyebrow">اختيارات المحمصة</span>
                <h2 style={{ marginBlockStart: '0.5rem' }}>الأكثر طلبًا هذا الشهر</h2>
                <p className="lede" style={{ marginBlockStart: '0.5rem' }}>
                  أربع قهوات وأدوات يعود إليها عملاؤنا كل شهر، جرّبناها قبل أن نعرضها.
                </p>
              </div>
              <Link to="/shop" className="link-arrow">
                تسوّق الكل
                <IconArrow size={16} />
              </Link>
            </div>
          </div>
          <div className="product-grid product-grid--4" data-reveal>
            {featured.map((product, index) => (
              <ProductCard key={product.slug} product={product} priority={index < 2} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell split split--media-first">
          <div className="split__media" data-reveal>
            <img src="/img/editorial/roastery.webp" alt="محمصة القهوة أثناء التحميص" loading="lazy" />
          </div>
          <div className="split__body" data-reveal>
            <span className="eyebrow">كيف نعمل</span>
            <h2>من المزرعة إلى فنجانك في أسبوع</h2>
            <p className="lede">
              نعمل بكميات صغيرة عن قصد. الكمية الصغيرة تعني أن كل دفعة تُذاق، وأن الكيس الذي يصلك لم
              يمكث في المخزن شهورًا.
            </p>
            <div className="steps">
              <div className="step">
                <span className="step__num">١</span>
                <div>
                  <div className="step__title">نختار</div>
                  <p className="step__text">
                    نشتري من مزارع صغيرة عبر مُصدّرين نتعامل معهم منذ سنوات، ونتذوق كل دفعة قبل الشراء.
                  </p>
                </div>
              </div>
              <div className="step">
                <span className="step__num">٢</span>
                <div>
                  <div className="step__title">نحمّص</div>
                  <p className="step__text">
                    محمصة سعة ٥ كجم، وجدول تحميص أسبوعي. كل دفعة لها رقم وتاريخ يُطبع على الكيس.
                  </p>
                </div>
              </div>
              <div className="step">
                <span className="step__num">٣</span>
                <div>
                  <div className="step__title">نشحن</div>
                  <p className="step__text">
                    أكياس بصمام أحادي الاتجاه، ونشحن خلال ٢٤ ساعة من التحميص لكل محافظات مصر.
                  </p>
                </div>
              </div>
            </div>
            <Link to="/about" className="link-arrow" style={{ marginBlockStart: '0.5rem' }}>
              اقرأ عن المحمصة
              <IconArrow size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="band-dark">
        <div className="shell band-dark__inner">
          <div data-reveal>
            <span className="eyebrow">قهوة عربية</span>
            <h2 style={{ marginBlock: '0.75rem 1rem' }}>الدلّة ليست أداة قديمة</h2>
            <p className="lede">
              نحمّص القهوة العربية فاتحة ونطحنها ناعمًا مع الهيل أو الزعفران. نفس المقادير كل مرة، لأن
              الطعم الذي تعرفه لا يجب أن يتغيّر من كيس لكيس.
            </p>
            <div className="row" style={{ gap: '0.6rem', marginBlockStart: '1.5rem', flexWrap: 'wrap' }}>
              <Link to="/shop?category=arabic" className="btn btn--light">
                قهوة عربية
              </Link>
              <Link to="/product/arabic-cardamom" className="btn btn--on-dark">
                الأكثر مبيعًا: بالهيل
              </Link>
            </div>
          </div>
          <div className="band-dark__media" data-reveal>
            <img src="/img/editorial/dallah.webp" alt="دلال قهوة عربية نحاسية" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <span className="eyebrow">وصفات التحضير</span>
            <h2>ثلاث طرق، نفس القهوة</h2>
            <p className="lede">
              كل منتج في المتجر مرفق بوصفة جاهزة. هذه الثلاثة نبدأ بها كل صباح في المحمصة.
            </p>
          </div>
          <div className="brew-grid" data-reveal>
            {RECIPES.map((recipe) => (
              <article key={recipe.title} className="brew-card">
                <div className="brew-card__head">
                  <span className="brew-card__title">{recipe.title}</span>
                  <span className="badge badge--tint">{recipe.tag}</span>
                </div>
                <div className="brew-card__specs">
                  {recipe.specs.map(([label, value]) => (
                    <div key={label}>
                      {label}
                      <b>{value}</b>
                    </div>
                  ))}
                </div>
                <p className="muted" style={{ fontSize: '0.82rem' }}>
                  {recipe.note}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="shell">
          <div className="newsletter" data-reveal>
            <div>
              <span className="eyebrow">رسالة المحمصة</span>
              <h2 style={{ marginBlock: '0.6rem 0.5rem' }}>موعد التحميص القادم في بريدك</h2>
              <p className="muted" style={{ fontSize: '0.92rem' }}>
                رسالة واحدة كل أسبوعين: ما حمّصناه، وصفة جديدة، وخصم ١٠٪ على أول طلب.
              </p>
            </div>
            <form className="newsletter__form" onSubmit={subscribe}>
              <input
                type="email"
                className="input"
                placeholder="بريدك الإلكتروني"
                aria-label="بريدك الإلكتروني"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <button type="submit" className="btn btn--brand">
                اشترك
              </button>
              <p className="muted" style={{ fontSize: '0.72rem', flexBasis: '100%' }}>
                <IconLeaf size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> هذا نموذج
                تجريبي، ولا يُخزَّن بريدك في أي مكان.
              </p>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
