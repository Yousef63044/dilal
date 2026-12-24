import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from './Toast.jsx';
import { Logo } from './Logo.jsx';

export function Footer() {
  const [email, setEmail] = useState('');
  const { push } = useToast();

  const subscribe = (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      push('اكتب بريدًا إلكترونيًا صحيحًا', 'error');
      return;
    }
    setEmail('');
    push('تم تسجيل بريدك — هنبعتلك موعد التحميص القادم');
  };

  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Logo />
            <p className="site-footer__note">
              محمصة قهوة مختصة في الجيزة. نحمّص على دفعات صغيرة ونشحن خلال ٢٤ ساعة من التحميص.
            </p>
          </div>

          <div>
            <h4>المتجر</h4>
            <ul className="footer-list">
              <li><Link to="/shop?category=beans">حبوب البن</Link></li>
              <li><Link to="/shop?category=arabic">قهوة عربية</Link></li>
              <li><Link to="/shop?category=gear">أدوات التحضير</Link></li>
              <li><Link to="/shop?category=cups">أكواب وفناجين</Link></li>
            </ul>
          </div>

          <div>
            <h4>المساعدة</h4>
            <ul className="footer-list">
              <li><Link to="/track">تتبّع طلبك</Link></li>
              <li><Link to="/about">الشحن والإرجاع</Link></li>
              <li><Link to="/about">أسئلة شائعة</Link></li>
              <li><Link to="/admin">لوحة الإدارة</Link></li>
            </ul>
          </div>

          <div>
            <h4>تواصل</h4>
            <ul className="footer-list">
              <li><a href="tel:+201000000000">٠١٠٠ ٠٠٠ ٠٠٠٠</a></li>
              <li><a href="mailto:hello@dilal.coffee">hello@dilal.coffee</a></li>
              <li>١٢ شارع المرازيق، الدقي</li>
              <li>٩ ص – ٧ م، الجمعة مقفول</li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} دِلَال — مشروع عرض أعمال، وليس متجرًا حقيقيًا.</span>
          <span>لا تُجرى أي مدفوعات إلكترونية. الدفع عند الاستلام فقط.</span>
        </div>
      </div>
    </footer>
  );
}
