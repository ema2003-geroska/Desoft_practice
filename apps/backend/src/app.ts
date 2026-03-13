import express from 'express';
import cors from 'cors';
import exportRouter from './routes/export.routes';

export function createApp() {
  const app = express();

  // ✅ allow localhost + your LAN IP + any LAN IP on port 4200
  const allowedOrigins = new Set([
    'http://localhost:4200',
    'http://127.0.0.1:4200',
    'http://192.168.100.221:4200',
  ]);

  app.use(cors({
    origin: (origin, cb) => {
      // allow Postman/curl (no Origin)
      if (!origin) return cb(null, true);

      // allow exact matches
      if (allowedOrigins.has(origin)) return cb(null, true);

      // allow any 192.168.x.x:4200 (so IP changes won’t break you)
      const okLan =
        /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:4200$/.test(origin);

      if (okLan) return cb(null, true);

      return cb(null, false); // DO NOT throw — just reject
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ✅ always answer preflight
  app.use((req, res, next) => {
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.use(express.json());

  app.use((req, _res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url} origin=${req.headers.origin}`);
    next();
  });

  app.use('/api/export', exportRouter);

  app.get('/health', (_req, res) => res.json({ ok: true }));
  return app;
}