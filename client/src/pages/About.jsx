import { Link } from 'react-router-dom';
import { IconArrow, IconFlame, IconLeaf, IconTruck } from '../components/Icons.jsx';

export default function About() {
  return (
    <>
      <div className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="مسار التصفح">
            <Link to="/">الرئيسية</Link>
            <span className="breadcrumb__sep">/</span>
            <span>قصتنا</span>
          </nav>
          <h1 style={{ marginBlockStart: '0.5rem' }}>محمصة صغيرة، بكميات صغيرة</h1>
          <p className="lede">
            دِلَال بدأت في ٢٠٢١ بمحمصة كيلوجرام واحد في مطبخ بالدقي. اليوم نحمّص أسبوعيًا على محمصة
            ٥ كجم، لكننا لم نكبّر الكميات على حساب الطزاجة.
          </p>
        </div>
      </div>

      <section className="section section--tight">
        <div className="shell split">
          <div className="split__media" data-reveal>
            <img src="/img/editorial/cafe.webp" alt="مساحة المحمصة" loading="lazy" />
          </div>
          <div className="split__body" data-reveal>
            <span className="eyebrow">الفكرة</span>
            <h2>لماذا نبيع بالكيلو لا بالطن</h2>
            <p className="lede">
              القهوة تبدأ تفقد أطيب ما فيها بعد ٤–٦ أسابيع من التحميص. لذلك نحمّص كل أسبوع بكميات
              تكفي أسبوعين، ونكتب تاريخ التحميص على كل كيس. لو وصلك كيس عمره شهر، فهذا خطأ منّا.
            </p>
            <div className="steps">
              <div className="step">
                <span className="step__num">
                  <IconFlame size={14} />
                </span>
                <div>
                  <div className="step__title">تحميص كل ثلاثاء</div>
                  <p className="step__text">دفعات صغيرة، وسجل لكل دفعة: المزرعة، الوزن، وقت التحميص.</p>
                </div>
              </div>
              <div className="step">
                <span className="step__num">
                  <IconLeaf size={14} />
                </span>
                <div>
                  <div className="step__title">شراء مباشر</div>
                  <p className="step__text">
                    نشتري من مُصدّرين نعرفهم بالاسم، ونعرف سعر المزرعة قبل سعرنا.
                  </p>
                </div>
              </div>
              <div className="step">
                <span className="step__num">
                  <IconTruck size={14} />
                </span>
                <div>
                  <div className="step__title">شحن سريع</div>
                  <p className="step__text">الطلبات تُشحن في نفس يوم التحميص أو اليوم التالي.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">الشحن والإرجاع</span>
            <h2>الأسئلة المتكررة</h2>
          </div>
          <div className="accordion" style={{ maxInlineSize: '52rem' }}>
            {[
              [
                'كم يستغرق التوصيل؟',
                'القاهرة والجيزة: ١–٢ يوم عمل. الإسكندرية والدلتا: ٢–٣ أيام. الصعيد والمحافظات النائية: ٣–٥ أيام.',
              ],
              [
                'هل الشحن مجاني؟',
                'نعم، للطلبات فوق ٩٠٠ ج.م. أقل من ذلك يُحسب حسب المحافظة، ويظهر بوضوح قبل تأكيد الطلب.',
              ],
              [
                'هل أستطيع إرجاع القهوة؟',
                'يمكنك الاستبدال خلال ٧ أيام إذا كان الكيس مغلقًا وبحالته الأصلية. القهوة المطحونة لا تُرجع لأسباب صحية.',
              ],
              [
                'كيف أدفع؟',
                'الدفع عند الاستلام فقط. لا تُطلب بيانات بطاقة، ولا توجد مدفوعات إلكترونية.',
              ],
              [
                'هل هذا متجر حقيقي؟',
                'هذا مشروع عرض أعمال (portfolio) — العلامة والمحتوى والبيانات تجريبية، والمدفوعات غير مفعّلة.',
              ],
            ].map(([q, a], index) => (
              <details key={q} className="accordion__item" open={index === 0}>
                <summary className="accordion__trigger" style={{ cursor: 'pointer', listStyle: 'none' }}>
                  {q}
                </summary>
                <div className="accordion__content" style={{ paddingBlockEnd: '1.1rem' }}>
                  {a}
                </div>
              </details>
            ))}
          </div>

          <div className="row" style={{ marginBlockStart: '2rem', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn btn--brand">
              تسوّق القهوة
              <IconArrow size={16} className="btn__icon" />
            </Link>
            <Link to="/track" className="btn btn--ghost">
              تتبّع طلبك
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
