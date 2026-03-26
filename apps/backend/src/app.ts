import express from 'express';
import cors from 'cors';
import exportRouter from './routes/export.routes';
import voteRoutes from './routes/vote.routes';

export function createApp() {
  const app = express();

  // ✅ allow localhost + your LAN IP + any LAN IP on port 4200
  const allowedOrigins = new Set([
    'http://localhost:4200',
    'http://127.0.0.1:4200',
    'http://192.168.100.221:4200',
  ]);

 app.use(cors({
  origin: true,        // reflect request origin
  credentials: true,   // allow cookies/auth headers
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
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
  app.use('/api/polls', voteRoutes);
  return app;
}