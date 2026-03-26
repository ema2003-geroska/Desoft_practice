import { Router } from 'express';
import { SessionModel } from '../models/session.model';
import { Poll, PollModel } from '../models/poll.model';

function makeCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export const sessionsRouter = Router();

/**
 * Create a new session (public)
 */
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

/**
 * Get session info by code (public)
 */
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

/**
 * Test endpoint (public)
 */
sessionsRouter.get('/__sessions_test', (_req, res) => {
  res.json({ ok: true });
});

/**
 * Get active poll for a session (public)
 */
sessionsRouter.get('/sessions/:code/active-poll', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();

  const session: any = await SessionModel.findOne({ code }).lean();
  if (!session) return res.status(404).json({ message: 'Session not found' });

  if (!session.activePollId) return res.json({ poll: null });

  const poll: any = await PollModel.findById(session.activePollId).lean();
  if (!poll) return res.json({ poll: null });

  // Only expose if live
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

/**
 * Create a new poll in a session (public)
 */
sessionsRouter.post('/sessions/:code/polls', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();
  const { question, options } = req.body as { question: string; options: string[] };

  if (!question || !options?.length)
    return res.status(400).json({ message: 'Invalid poll data' });

  const session = await SessionModel.findOne({ code });
  if (!session) return res.status(404).json({ message: 'Session not found' });

  // Create the poll with sessionCode, not sessionId
  const poll = await PollModel.create({
    sessionCode: session.code,
    question,
    options: options.map((text) => ({ text })),
    status: 'draft', // default status
  } as Poll); // cast as Poll so TS knows the shape

  // Set this poll as active in the session
  session.activePollId = poll._id;
  await session.save();

  // Return to frontend
  return res.status(201).json({
    id: poll._id.toString(),
    question: poll.question,
    options: poll.options.map((o) => ({
      _id: o._id.toString(),
      text: o.text,
      votes: o.votes ?? 0,
      voters: o.voters ?? []
    })),
    status: poll.status
  });
});