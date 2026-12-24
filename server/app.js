import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { db, DB_PATH, migrate, isSeeded } from './db.js';
import { seed } from './seed.js';
import { admin } from './routes/admin.js';
import { catalogue } from './routes/catalogue.js';
import { checkout } from './routes/checkout.js';
import { ApiError } from './lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');
const isProd = process.env.NODE_ENV === 'production';

export function createApp() {
migrate();
if (!isSeeded()) {
  const result = seed();
  if (!result.skipped) console.log('[db] seeded demo catalogue and orders');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '64kb' }));

// Tiny cookie parser — the only cookie this app uses is the admin session.
app.use((req, res, next) => {
  const header = req.headers.cookie;
  req.cookies = {};
  if (header) {
    for (const part of header.split(';')) {
      const idx = part.indexOf('=');
      if (idx > 0) req.cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  next();
});

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (isProd) {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "img-src 'self' data:",
        "style-src 'self' 'unsafe-inline'",
        "script-src 'self'",
        "font-src 'self'",
        "connect-src 'self'",
        "form-action 'self'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ].join('; ')
    );
  }
  next();
});

app.get('/api/health', (req, res) => {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM products').get();
  res.json({ ok: true, products: n, db: path.basename(DB_PATH), uptime: Math.round(process.uptime()) });
});

app.use('/api', catalogue);
app.use('/api', checkout);
app.use('/api/admin', admin);

app.use('/api', (req, res) => {
  res.status(404).json({ error: { code: 'not_found', message: 'مسار غير موجود' } });
});

if (fs.existsSync(CLIENT_DIST)) {
  app.use(
    express.static(CLIENT_DIST, {
      index: false,
      setHeaders(res, filePath) {
        if (/\/assets\//.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(webp|woff2|svg|png|jpg)$/.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=604800');
        } else {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res
      .status(200)
      .type('html')
      .send(
        `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
         <title>دِلَال — واجهة المتجر غير مبنية بعد</title>
         <body style="font-family:system-ui;padding:3rem;line-height:1.9;background:#fbf7f0;color:#17120e">
         <h1>الواجهة غير مبنية</h1>
         <p>شغّل <code>npm run dev</code> للتطوير، أو <code>npm run build</code> ثم <code>npm start</code> للتشغيل الكامل.</p>
         <p>واجهة الـ API تعمل الآن على <code>/api/health</code>.</p></body></html>`
      );
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details ?? null },
    });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'bad_json', message: 'صيغة الطلب غير صحيحة' } });
  }
  console.error('[error]', err);
  res.status(500).json({ error: { code: 'server_error', message: 'حدث خطأ غير متوقع' } });
});

  return app;
}
