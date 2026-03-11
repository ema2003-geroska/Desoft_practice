import { Router } from 'express';
import { SessionModel } from '../models/session.model';
import { PollModel } from '../models/poll.model';

function makeCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export const sessionsRouter = Router();

sessionsRouter.post('/sessions', async (req, res) => {
  const title = String(req.body?.title ?? '').trim() || 'Untitled Session';

  let code = makeCode();
  for (let i = 0; i < 10; i++) {
    const exists = await SessionModel.exists({ code });
    if (!exists) break;
    code = makeCode();
  }

  const session = await SessionModel.create({ title, code, isActive: true });

  return res.status(201).json({
    id: String(session._id),
    code: session.code,
    title: session.title,
    isActive: session.isActive
  });
});
sessionsRouter.get('/sessions/:code', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();
  const session = await SessionModel.findOne({ code }).lean();

  if (!session) return res.status(404).json({ message: 'Session not found' });

  return res.json({
    code: session.code,
    title: session.title,
    isActive: session.isActive,
    activePollId: session.activePollId ? String(session.activePollId) : null
  });
});
sessionsRouter.get('/__sessions_test', (_req, res) => {
  res.json({ ok: true });
});
sessionsRouter.get('/sessions/:code/active-poll', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();

  const session: any = await SessionModel.findOne({ code }).lean();
  if (!session) return res.status(404).json({ message: 'Session not found' });

  // If no active poll set on session -> nothing to show
  if (!session.activePollId) return res.json({ poll: null });

  const poll: any = await PollModel.findById(session.activePollId).lean();
  if (!poll) return res.json({ poll: null });

  // ✅ IMPORTANT: Only expose if LIVE
  if (String(poll.status) !== 'live') return res.json({ poll: null });

  return res.json({
    poll: {
      id: String(poll._id),
      question: String(poll.question ?? ''),
      options: (poll.options ?? []).map((o: any) => ({
        _id: String(o._id),
        text: String(o.text ?? '')
      })),
      endsAt: poll.endsAt ? new Date(poll.endsAt).toISOString() : null
    }
  });
});

