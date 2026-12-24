import { db, DB_PATH } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 3001);
const isProd = process.env.NODE_ENV === 'production';
const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`[dilal] http://localhost:${PORT}  (${isProd ? 'production' : 'development'})`);
  console.log(`[dilal] database: ${DB_PATH}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}

export { app, server };
