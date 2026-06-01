import express from 'express';
import cors from 'cors';
import exportRouter from './routes/export.routes';
import voteRoutes from './routes/vote.routes';
import analyticsRoutes from './routes/analytics.routes';

export function createApp() {
  const app = express();

 app.use(cors({
  origin: (origin, cb) => cb(null, true),
  credentials: true,   // allow cookies/auth headers
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));

  app.use(express.json());

  app.use((req, _res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url} origin=${req.headers.origin}`);
    next();
  });

  app.use('/api/export', exportRouter);
  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/polls', voteRoutes);
  app.use('/api/analytics', analyticsRoutes);
  return app;
}