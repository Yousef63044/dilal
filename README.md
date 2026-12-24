# دِلَال — Dilal

**متجر قهوة عربي كامل (Full-stack) بواجهة عربية من اليمين إلى اليسار.**
A complete Arabic-first (RTL) e-commerce store: catalogue, search, variants, cart, checkout with a real order record, and an admin screen for orders. Built as a portfolio project.

> **ملاحظة صريحة:** هذا مشروع عرض أعمال، وليس متجرًا حقيقيًا. العلامة والمنتجات والأسعار والطلبات التجريبية كلها مُختلقة، ولا توجد مدفوعات إلكترونية. الطلب يُسجَّل فعليًا في قاعدة بيانات SQLite، لكن لا يُخصم أي مال.

---

## المحتويات

- [لمحة سريعة](#لمحة-سريعة)
- [تشغيل المشروع محليًا](#تشغيل-المشروع-محليًا)
- [البنية المعمارية](#البنية-المعمارية)
- [مخطط قاعدة البيانات](#مخطط-قاعدة-البيانات)
- [مسارات الـ API](#مسارات-الـ-api)
- [لوحة الإدارة](#لوحة-الإدارة)
- [قرارات التصميم](#قرارات-التصميم)
- [العربية و RTL والوصولية](#العربية-و-rtl-والوصولية)
- [النشر](#النشر)
- [ما هو خارج النطاق](#ما-هو-خارج-النطاق)
- [الصور والخطوط](#الصور-والخطوط)

---

## لقطات الشاشة

| الصفحة الرئيسية (سطح المكتب) |
|---|
| ![الرئيسية](docs/screens/home-desktop.webp) |

| المتجر | صفحة المنتج |
|---|---|
| ![المتجر](docs/screens/shop.webp) | ![المنتج](docs/screens/product.webp) |

| السلة | إتمام الطلب |
|---|---|
| ![السلة](docs/screens/cart.webp) | ![الدفع](docs/screens/checkout.webp) |

| صفحة الطلب | لوحة الإدارة |
|---|---|
| ![الطلب](docs/screens/order.webp) | ![الإدارة](docs/screens/admin-orders.webp) |

| تفاصيل الطلب في الإدارة | الرئيسية على الموبايل |
|---|---|
| ![تفاصيل الطلب](docs/screens/admin-order.webp) | ![موبايل](docs/screens/home-mobile.webp) |

المتجر على الموبايل:

![المتجر على الموبايل](docs/screens/mobile-shop.webp)


## لمحة سريعة

| | |
|---|---|
| **الواجهة** | React 18 + React Router + Vite، CSS مكتوب يدويًا (بلا إطار عمل)، RTL أصلي، mobile-first |
| **الـ API** | Node.js + Express 4، REST، JSON، تحقّق من المدخلات، جلسة إدارة موقّعة |
| **قاعدة البيانات** | SQLite عبر `better-sqlite3`، مخطط مُهاجَر تلقائيًا، بيانات تجريبية جاهزة |
| **الاختبارات** | `node:test` — ١٥ اختبارًا على الـ API (تسعير، مخزون، طلبات، صلاحيات) |
| **التبعيات** | ٥ حزم إنتاج فقط، بلا خدمات مدفوعة وبلا مفاتيح API |

### ما يمكن تجربته

- **الكتالوج**: ١٨ منتجًا في ٤ أقسام، بحث عربي يتجاهل التشكيل والهمزات، ترتيب، تصفية، ترقيم صفحات.
- **صفحة المنتج**: معرض صور، أوزان متعددة بأسعار مختلفة، اختيار الطحن، المخزون الفعلي، وصفة تحضير، منتجات مشابهة.
- **السلة**: درج سلة منزلق + صفحة سلة، محفوظة في `localStorage`، شريط تقدّم للشحن المجاني.
- **الدفع**: نموذج توصيل مع ٢٧ محافظة وتسعير شحن حسب المنطقة، تحقّق من رقم الموبايل المصري، وإنشاء طلب برقم مثل `DL-2612-0107`.
- **تأكيد الطلب**: صفحة طلب بخط زمني للحالة، محمية برقم الموبايل (رقم الطلب وحده لا يكفي).
- **الإدارة**: دخول بكلمة مرور، إحصاءات، جدول طلبات مع تصفية وبحث، صفحة طلب لتحديث الحالة (وإلغاء الطلب يعيد الكميات للمخزون).

---

## تشغيل المشروع محليًا

```bash
# ١) ثبّت التبعيات
npm install

# ٢) شغّل الواجهة والـ API معًا (Vite على 5173، الـ API على 3001)
npm run dev
```

افتح <http://localhost:5173>. قاعدة البيانات تُنشأ وتُزرع تلقائيًا في أول تشغيل (`data/dilal.db`).

**للتشغيل كنسخة إنتاج واحدة (الـ API يخدم ملفات الواجهة المبنية):**

```bash
npm run build
npm start          # http://localhost:3001
```

### أوامر متاحة

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | الـ API مع `--watch` + Vite معًا |
| `npm run build` | بناء الواجهة إلى `client/dist` |
| `npm start` | تشغيل إنتاجي (NODE_ENV=production) |
| `npm run seed` | زرع البيانات إن كانت القاعدة فارغة |
| `npm run seed:reset` | حذف البيانات وإعادة زرعها من جديد |
| `npm test` | تشغيل اختبارات الـ API |

### متغيّرات البيئة

| المتغيّر | الافتراضي | الوصف |
|---|---|---|
| `PORT` | `3001` | منفذ الخادم |
| `ADMIN_PASSWORD` | `dilal-admin` | كلمة مرور لوحة الإدارة — **غيّرها قبل أي نشر** |
| `DATABASE_PATH` | `data/dilal.db` | مسار ملف SQLite |
| `NODE_ENV` | — | `production` يفعّل رؤوس أمان و CSP |

### حسابات التجربة

- لوحة الإدارة: <http://localhost:3001/admin> — كلمة المرور `dilal-admin`.
- طلب تجريبي للاطلاع: `DL-2612-0101` مع الموبايل `01012345678`.

---

## البنية المعمارية

```
dilal/
├── server/                 # طبقة الـ API
│   ├── app.js              # تركيب Express (اختبارات + إنتاج)
│   ├── index.js            # نقطة التشغيل
│   ├── db.js               # اتصال SQLite + الهجرة
│   ├── schema.sql          # مخطط قاعدة البيانات
│   ├── seed-data.js        # محتوى تجريبي (منتجات، محافظات، شحن)
│   ├── seed.js             # زرع البيانات + طلبات تجريبية
│   ├── lib/
│   │   ├── orders.js       # تسعير السلة، الشحن، إنشاء الطلب (معاملة واحدة)
│   │   ├── serialize.js    # تحويل صفوف SQL إلى شكل الـ API
│   │   ├── arabic.js       # تطبيع النص العربي للبحث
│   │   └── http.js         # أخطاء، تحقّق، أدوات
│   └── routes/
│       ├── catalogue.js    # الأقسام والمنتجات والبحث
│       ├── checkout.js     # التسعير، الطلبات، تتبّع الطلب
│       └── admin.js        # الجلسة، الطلبات، الإحصاءات
├── client/                 # الواجهة
│   ├── index.html          # lang="ar" dir="rtl"
│   ├── public/img/         # صور المنتجات (WebP، مقاسان لكل صورة)
│   ├── public/fonts/       # خطوط مستضافة محليًا (woff2)
│   └── src/
│       ├── pages/          # Home, Shop, Product, Cart, Checkout, OrderDetail, Track, About, Admin
│       ├── components/     # Header, CartDrawer, ProductCard, Stepper, Toast…
│       ├── lib/            # api.js, cart.jsx (Context + localStorage), format.js
│       └── styles/         # base (tokens) + ui + layout + pages
├── test/api.test.js        # اختبارات الـ API
├── scripts/                # dev runner، start، أداة لقطات الشاشة
└── data/                   # ملف SQLite (غير مُتتبَّع في git)
```

**مسار الطلب في ثلاث طبقات:**

1. **الواجهة** تحتفظ بالسلة كمعرّفات وكميات فقط (`variantId` + `quantity` + الطحن). لا تحتفظ بأسعار موثوقة.
2. **الـ API** يعيد تسعير السلة من قاعدة البيانات عند كل تغيير، ويتحقق من المخزون، ويحسب الشحن من المحافظة.
3. **قاعدة البيانات** تُنشئ الطلب داخل معاملة واحدة: رقم طلب متسلسل، بنود الطلب، خصم المخزون، وسجل حالة أولي. إذا فشل أي جزء، لا يُكتب شيء.

> **لماذا لا أسعار من المتصفح؟** لأن أي شخص يستطيع تعديل `localStorage`. الأسعار والكميات تأتي دائمًا من الخادم، والواجهة تعرض ما يعيده الخادم.

---

## مخطط قاعدة البيانات

```
categories ──1:N── products ──1:N── product_images
                         ├──1:N── product_variants   (الوحدة القابلة للشراء: وزن/مقاس)
                         └──1:N── grind_options      (اختيار مجاني لا يغيّر السعر)

shipping_zones ──1:N── governorates (٢٧ محافظة)

orders ──1:N── order_items   (نسخة ثابتة من اسم المنتج وسعره وقت الطلب)
      └──1:N── order_events  (سجل الحالات)

admin_sessions (تخزين هاش التوكن فقط)
```

### الجداول

| الجدول | أهم الأعمدة | ملاحظات |
|---|---|---|
| `categories` | `slug`, `name`, `tagline`, `image`, `sort_order` | ٤ أقسام |
| `products` | `slug`, `name`, `category_id`, `base_price_cents`, `roast_level`, `tasting_notes` (JSON), `brew_recipe` (JSON), `search_blob`, `is_featured`, `is_active` | `search_blob` نص مُطبَّع للبحث |
| `product_images` | `product_id`, `path`, `thumb`, `alt`, `sort_order` | صورتان لكل منتج (1200×1500 و 600×750) |
| `product_variants` | `sku`, `label`, `weight_g`, `price_cents`, `stock`, `is_default` | الوحدة التي تُضاف للسلة |
| `grind_options` | `product_id`, `label` | «حبوب كاملة، تركي، إسبريسو…» |
| `shipping_zones` | `code`, `fee_cents` | ٦ مناطق |
| `governorates` | `slug`, `name`, `zone_id` | ٢٧ محافظة |
| `orders` | `order_number`, `status`, `customer_name`, `phone`, `governorate_slug`, `address`, `subtotal_cents`, `shipping_cents`, `total_cents`, `item_count` | `status ∈ {pending, confirmed, packed, shipped, delivered, canceled}` |
| `order_items` | `product_name`, `variant_label`, `grind_label`, `unit_price_cents`, `quantity`, `line_total_cents`, `image` | لقطة وقت الشراء — لا تتأثر بتغيّر السعر لاحقًا |
| `order_events` | `order_id`, `status`, `note`, `actor`, `created_at` | الخط الزمني في صفحة الطلب |
| `admin_sessions` | `token_hash` (SHA-256), `expires_at` | صلاحية ١٢ ساعة |

**المال** يُخزَّن كأعداد صحيحة بالقرش (`price_cents`)، لا `FLOAT`، لتجنّب أخطاء التقريب.
**التواريخ** نصوص ISO-8601 بتوقيت UTC.

---

## مسارات الـ API

كل المسارات تُرجع JSON. الأخطاء بالشكل `{ "error": { "code", "message", "details" } }` وبالرسائل العربية.

### المتجر

| الطريقة | المسار | الوصف |
|---|---|---|
| `GET` | `/api/health` | فحص الحالة وعدد المنتجات |
| `GET` | `/api/meta` | بيانات العلامة، مناطق الشحن، الـ ٢٧ محافظة |
| `GET` | `/api/categories` | الأقسام مع عدد المنتجات |
| `GET` | `/api/products` | `?category=&q=&sort=&page=&limit=&featured=` → `{items, total, totalPages, facets}` |
| `GET` | `/api/products/:slug` | تفاصيل المنتج: صور، أوزان، خيارات طحن، مشابهات |
| `GET` | `/api/search/suggest?q=` | اقتراحات البحث في الهيدر |
| `POST` | `/api/cart/quote` | `{items:[{variantId,quantity,grind}], governorateSlug}` → تسعير موثوق |
| `POST` | `/api/orders` | إنشاء طلب → `201 {order}` |
| `GET` | `/api/orders/:orderNumber?phone=` | قراءة طلب (رقم الموبايل شرط) |
| `GET` | `/api/shipping/:slug` | سعر الشحن لمحافظة |

**مثال — التسعير قبل الطلب:**

```bash
curl -s localhost:3001/api/cart/quote \
  -H 'content-type: application/json' \
  -d '{"items":[{"variantId":1,"quantity":2}],"governorateSlug":"alexandria"}'
```

```json
{
  "lines": [{ "variantId": 1, "name": "إثيوبيا جوجي", "variantLabel": "٢٥٠ جم",
              "unitPriceCents": 32000, "quantity": 2, "lineTotalCents": 64000 }],
  "issues": [],
  "subtotalCents": 64000,
  "shippingCents": 5500,
  "totalCents": 69500,
  "freeShipping": false,
  "remainingForFreeCents": 26000,
  "governorate": { "slug": "alexandria", "name": "الإسكندرية", "zone": "alex" }
}
```

### الإدارة (تتطلب جلسة)

| الطريقة | المسار | الوصف |
|---|---|---|
| `POST` | `/api/admin/login` | `{password}` → كوكي `dilal_admin` (httpOnly) |
| `POST` | `/api/admin/logout` | إنهاء الجلسة |
| `GET` | `/api/admin/session` | هل الجلسة صالحة |
| `GET` | `/api/admin/orders` | `?status=&q=&page=` + عدّادات لكل حالة |
| `GET` | `/api/admin/orders/:orderNumber` | طلب كامل مع سجل الحالات |
| `PATCH` | `/api/admin/orders/:orderNumber` | `{status, note}` — تغيير الحالة |
| `GET` | `/api/admin/stats` | المبيعات، الطلبات المفتوحة، آخر ١٤ يومًا، الأكثر مبيعًا، مخزون منخفض |

**أكواد الأخطاء:** `not_found`، `invalid_checkout` (مع `details.fields`)، `invalid_quantity`، `stock_changed`، `empty_cart`، `unauthorized`، `too_many_attempts` (٤٢٩).

---

## لوحة الإدارة

`/admin` — صفحة واحدة بثلاث حالات:

1. **تسجيل الدخول**: كلمة مرور واحدة من متغيّر البيئة، مع حد ٨ محاولات لكل IP كل ١٠ دقائق، ومقارنة بزمن ثابت (`timingSafeEqual`).
2. **الطلبات**: ٤ بطاقات إحصاء، مخطط ١٤ يومًا، تبويبات حالة، بحث، جدول (يتحوّل إلى بطاقات على الموبايل).
3. **تفاصيل الطلب**: بيانات العميل، البنود، سجل الحالات، وأزرار تحديث الحالة.

الجلسة: توكن عشوائي ٣٢ بايت يُخزَّن **هاشه** فقط في القاعدة، في كوكي `httpOnly` + `sameSite=lax`، وينتهي بعد ١٢ ساعة. لا JWT، لأن جلسة قابلة للإبطال من الخادم أبسط وأأمن هنا.

---

## قرارات التصميم

| القرار | السبب |
|---|---|
| **SQLite بدل Postgres** | المشروع يعمل بـ `npm install && npm run dev` بلا أي حساب أو خدمة. المخطط قياسي وينتقل إلى Postgres بتغييرات صغيرة (`SERIAL`، `timestamptz`). |
| **السلة في المتصفح، التسعير على الخادم** | أفضل توازن: تجربة فورية بلا طلبات شبكة لكل نقرة، مع ضمان أن ما يُدفع هو ما تحسبه القاعدة. |
| **`search_blob` مُطبَّع بدل FTS5** | ١٨ منتجًا فقط؛ التطبيع (إزالة التشكيل، توحيد أ/إ/آ → ا، ة → ه، ى → ي) يحل معظم مشاكل البحث العربي بلا تعقيد. عند آلاف المنتجات، الخطوة التالية هي FTS5 بمُجزِّئ `unicode61`. |
| **لقطة بيانات في `order_items`** | تغيير سعر منتج أو حذفه لا يجب أن يغيّر فاتورة قديمة. |
| **الوزن كـ variant، والطحن كخيار مجاني** | الوزن يغيّر السعر (وهو وحدة المخزون)، والطحن لا يغيّره — فصلهما يمنع تضاعف الصفوف (٣ أوزان × ٦ طحنات = ١٨ SKU بدل ٣). |
| **إلغاء الطلب يعيد المخزون** | في معاملة واحدة مع تحديث الحالة، حتى لا يضيع الفرق بين السجل والمخزون. |
| **CSS مكتوب يدويًا** | تحكّم كامل في RTL، وحجم أقل من ٥٠ كيلوبايت، ونظام تصميم واضح (متغيّرات CSS). |
| **خطوط مستضافة محليًا** | لا طلبات لـ Google Fonts، ولا انتهاك للخصوصية، وتحميل أسرع. |
| **الصور WebP بمقاسين** | ٨ ميجابايت لكل الصور، مع `loading="lazy"` و`width/height` لمنع الاهتزاز. |

### أرقام الأداء (بناء إنتاجي)

- JS: **~247 KB** (76 KB مضغوطة بـ gzip)
- CSS: **~48 KB** (9 KB gzip)
- الصور: WebP بمقاسين، تحميل تدريجي
- لا توجد مكتبات UI أو أيقونات خارجية — كل الأيقونات SVG مضمّنة

---

## العربية و RTL والوصولية

- `<html lang="ar" dir="rtl">` من أول بايت، وكل التنسيق بـ **خصائص منطقية** (`margin-inline-start`, `inset-inline-end`, `padding-block`) بدل `left/right` — لذا يعمل التخطيط في الاتجاهين دون نسخة ثانية من CSS.
- **أرقام لاتينية** (`320 ج.م`) لأنها العُرف في المتاجر المصرية، مع `font-variant-numeric: tabular-nums` لاصطفاف الأسعار.
- **خطان**: Amiri (Naskh) للعناوين وIBM Plex Sans Arabic للنصوص — كلاهما بترخيص OFL ومستضاف محليًا.
- **الوصولية**: تنقّل بلوحة المفاتيح، `:focus-visible` واضح، `aria-pressed` على أزرار الخيارات، `aria-live` على عدّاد السلة والتنبيهات، `aria-invalid` على الحقول الخاطئة، احترام `prefers-reduced-motion`، ونِسَب تباين مناسبة (٤.٥:١ أو أعلى للنص الأساسي).
- **موبايل أولًا**: شبكة منتجات بعمودين، شريط شراء ثابت في صفحة المنتج، درج سلة، وجداول إدارة تتحول إلى بطاقات.

---

## النشر

المشروع يحتاج عملية Node واحدة + قرصًا دائمًا لملف SQLite. لا يحتاج قاعدة بيانات مُدارة.

### الخيار ١: أي منصة تشغّل Node (Render، Railway، Fly.io، VPS)

```bash
npm install
npm run build
ADMIN_PASSWORD="كلمة-مرور-قوية" NODE_ENV=production npm start
```

على Render/Railway: أمر البناء `npm install && npm run build`، وأمر التشغيل `npm start`، مع **قرص دائم (Persistent Disk)** مثبّت على `/data` وتعيين `DATABASE_PATH=/data/dilal.db` — وإلا فُقدت الطلبات مع كل إعادة نشر.

### الخيار ٢: Docker

```bash
docker build -t dilal .
docker run -p 3001:3001 -e ADMIN_PASSWORD=change-me -v dilal-data:/app/data dilal
```

### الخيار ٣: واجهة ثابتة فقط (بلا API)

`npm run build` يُنتج `client/dist`، لكن المتجر يحتاج الـ API للمنتجات والطلبات — لا تنشر الواجهة وحدها على استضافة ثابتة وتتوقع أن تعمل.

### قائمة تحقّق قبل النشر

- [ ] `ADMIN_PASSWORD` قوي وغير افتراضي
- [ ] `NODE_ENV=production` (يفعّل CSP ورؤوس الأمان)
- [ ] `DATABASE_PATH` على قرص دائم
- [ ] نسخة احتياطية دورية لملف `.db`
- [ ] HTTPS (الكوكي `secure` يُفعَّل تلقائيًا في الإنتاج)

---

## ما هو خارج النطاق

هذه حدود واضحة عن قصد، لا نقصًا في التنفيذ:

- **المدفوعات**: لا بوابات دفع ولا بطاقات. الدفع عند الاستلام فقط، والنموذج لا يجمع أي بيانات بنكية.
- **حسابات العملاء**: لا تسجيل دخول للعملاء؛ الطلب برقم موبايل، والتتبّع برقم الطلب + الموبايل.
- **إدارة الكتالوج من الواجهة**: المنتجات تُدار عبر `seed-data.js` وقاعدة البيانات مباشرة. إضافة CRUD للمنتجات هي الخطوة التالية الطبيعية.
- **الطلبات في الوقت الحقيقي**: لا WebSocket؛ لوحة الإدارة تُحدَّث بزر «تحديث».
- **البريد الإلكتروني**: نموذج النشرة تجريبي ولا يُخزّن شيئًا.

### لو أردت تطويره لاحقًا

1. CRUD للمنتجات في لوحة الإدارة + رفع صور.
2. FTS5 للبحث عند تجاوز ألف منتج.
3. كوبونات خصم وجداول `discounts`.
4. إشعارات الطلب عبر البريد أو واتساب.
5. اختبارات واجهة (Playwright) بجانب اختبارات الـ API.

---

## الصور والخطوط

- **الصور**: ٣٦ صورة من [Unsplash](https://unsplash.com) بترخيص Unsplash (مجاني للاستخدام التجاري، بلا إلزام بالإسناد). المصوّرون مذكورون في [`docs/ATTRIBUTIONS.md`](docs/ATTRIBUTIONS.md).
- **الخطوط**: [Amiri](https://fonts.google.com/specimen/Amiri) و[IBM Plex Sans Arabic](https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic) — كلاهما SIL Open Font License 1.1، مستضافان محليًا في `client/public/fonts/`.
- **العلامة**: «دِلَال» علامة مُختلقة، والشعار (الدلّة) مرسوم بـ SVG داخل المشروع.

## الترخيص

كود المشروع تحت ترخيص MIT — استخدمه وتعلّم منه. الصور والخطوط تخضع لتراخيصها الأصلية المذكورة أعلاه.

---

<div align="center">

**دِلَال** · محمصة قهوة مختصة — الجيزة
صُنع كمشروع عرض أعمال لطالب تطوير ويب.

</div>
