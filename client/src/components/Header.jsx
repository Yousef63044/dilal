import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { IconBag, IconClose, IconMenu, IconSearch } from './Icons.jsx';
import { Logo } from './Logo.jsx';

const NAV = [
  { to: '/shop', label: 'المتجر' },
  { to: '/shop?category=beans', label: 'حبوب البن' },
  { to: '/shop?category=arabic', label: 'قهوة عربية' },
  { to: '/shop?category=gear', label: 'الأدوات' },
  { to: '/about', label: 'قصتنا' },
];

function SearchBox({ compact = false, onNavigate }) {
  const [value, setValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const wrapRef = useRef(null);

  useEffect(() => {
    if (value.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .suggest(value.trim())
        .then((data) => setSuggestions(data.suggestions))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  useEffect(() => {
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submit = (event) => {
    event.preventDefault();
    const q = value.trim();
    if (!q) return;
    setOpen(false);
    onNavigate?.();
    navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <form
      className={`search ${compact ? 'search--compact' : ''}`}
      role="search"
      onSubmit={submit}
      ref={wrapRef}
    >
      <IconSearch className="search__icon" />
      <input
        type="search"
        className="search__input"
        placeholder="ابحث…"
        aria-label="البحث في المتجر"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      <button type="submit" className="search__submit">
        ابحث
      </button>
      {open && suggestions.length > 0 ? (
        <div className="search__panel">
          {suggestions.map((item) => (
            <button
              key={item.slug}
              type="button"
              className="search__option"
              onClick={() => {
                setOpen(false);
                setValue('');
                onNavigate?.();
                navigate(`/product/${item.slug}`);
              }}
            >
              {item.name}
              <small>{item.subtitle}</small>
            </button>
          ))}
        </div>
      ) : null}
    </form>
  );
}

export function Header() {
  const { count, openCart } = useCart();
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bumped, setBumped] = useState(false);
  const location = useLocation();
  const previousCount = useRef(count);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (count > previousCount.current) {
      setBumped(true);
      const timer = setTimeout(() => setBumped(false), 320);
      previousCount.current = count;
      return () => clearTimeout(timer);
    }
    previousCount.current = count;
    return undefined;
  }, [count]);

  useEffect(() => {
    document.body.classList.toggle('is-locked', menuOpen);
    return () => document.body.classList.remove('is-locked');
  }, [menuOpen]);

  return (
    <>
      <div className="announce">
        <div className="announce__inner">
          <span>شحن مجاني للطلبات فوق ٩٠٠ ج.م</span>
          <span className="announce__dot" />
          <span className="announce__item--extra">نحمّص كل يوم ثلاثاء، ونشحن خلال ٢٤ ساعة</span>
          <span className="announce__dot announce__item--extra" />
          <span className="announce__item--extra">الدفع عند الاستلام</span>
        </div>
      </div>

      <header className={`site-header ${stuck ? 'is-stuck' : ''}`}>
        <div className="shell site-header__inner">
          <div className="row" style={{ gap: '0.5rem' }}>
            <button
              type="button"
              className="icon-btn menu-btn"
              aria-label="القائمة"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <IconMenu />
            </button>
            <Link to="/" aria-label="دِلَال — الصفحة الرئيسية">
              <Logo />
            </Link>
          </div>

          <nav className="nav" aria-label="التنقل الرئيسي">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav__link ${isActive && location.search === (item.to.split('?')[1] ? `?${item.to.split('?')[1]}` : '') ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <SearchBox compact />
            <button type="button" className="cart-btn" onClick={openCart} aria-label={`السلة، ${count} منتج`}>
              <IconBag size={20} />
              <span className="cart-btn__count num" style={{ display: count ? 'grid' : 'none' }}>
                <span className={bumped ? 'is-bumped' : ''}>{count}</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="قائمة التنقل">
          <div className="mobile-menu__head">
            <Logo />
            <button type="button" className="icon-btn" aria-label="إغلاق" onClick={() => setMenuOpen(false)}>
              <IconClose />
            </button>
          </div>
          <div style={{ marginBlockEnd: '1.25rem' }}>
            <SearchBox onNavigate={() => setMenuOpen(false)} />
          </div>
          <nav className="mobile-menu__nav" aria-label="روابط القائمة">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className="mobile-menu__link">
                {item.label}
                <span aria-hidden="true">←</span>
              </Link>
            ))}
          </nav>
          <div className="mobile-menu__foot">
            <a href="tel:+201000000000">اتصل بنا: ٠١٠٠ ٠٠٠ ٠٠٠٠</a>
            <span>الدقي، الجيزة — من ٩ ص إلى ٧ م</span>
          </div>
        </div>
      ) : null}
    </>
  );
}
