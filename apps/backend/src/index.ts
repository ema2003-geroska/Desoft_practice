import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import { connectDb } from './db';
import { createApp } from './app';
import { setupRealtime } from './realtime/socket';
import { sessionsRouter } from './routes/sessions.routes';
import { createHostPollsRouter } from './routes/host-polls.routes';
import authRouter from './routes/auth.router';

console.log('sessionsRouter type:', typeof sessionsRouter);

const PORT = Number(process.env.PORT ?? 3000);
const FRONTEND_URL = String(process.env.FRONTEND_URL ?? 'http://localhost:4200');
const MONGO_URL = String(process.env.MONGO_URL ?? '');

async function bootstrap() {
  await connectDb(MONGO_URL);

  const app = createApp();
  app.get('/__debug', (_req, res) => res.send('BACKEND OK'));
  app.use('/api/auth', authRouter);
  const server = http.createServer(app);

  const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true
  }
});
app.set('io', io); 
app.use('/api', sessionsRouter);
console.log('mounted /api sessionsRouter');
app.use('/api', createHostPollsRouter(io));


  setupRealtime(io);

server.listen(PORT, () => {
  //server.listen(PORT, '0.0.0.0', () => {
   console.log(`✅ API running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((e) => {
  console.error('❌ Failed to start', e);
  process.exit(1);
});
