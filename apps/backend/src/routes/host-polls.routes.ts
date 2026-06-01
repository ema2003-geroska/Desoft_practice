import { Router } from 'express';
import type { Server } from 'socket.io';
import mongoose from 'mongoose';
import { PollModel } from '../models/poll.model';
import { SessionModel } from '../models/session.model';
import { VoteModel } from '../models/vote.model';
import { CommentModel } from '../models/comment.model';
import { SavedPollModel } from '../models/saved-poll.model';
import { authMiddleware } from '../middleware/auth.middleware';
import { attachVotesToPoll } from '../utils/poll.utils';
import PollAnalytics from '../models/poll-analytics.model';

function roomName(code: string) {
  return `session:${code}`;
}

async function computeResults(pollId: string) {
  const rows = await VoteModel.aggregate([
    { $match: { pollId: new mongoose.Types.ObjectId(pollId) } },
    { $group: { _id: '$optionId', count: { $sum: 1 } } }
  ]);

  return rows.map((r) => ({ optionId: String(r._id), count: Number(r.count) }));
}

// sessionCode -> timeout
const endTimersBySession = new Map<string, NodeJS.Timeout>();

export function createHostPollsRouter(io: Server) {
  const router = Router();

  async function endPollNow(code: string, pollId: string) {
    const session = await SessionModel.findOne({ code });
    if (!session) return { ok: false as const, status: 404, message: 'Session not found' };

    const poll: any = await PollModel.findOne({ _id: pollId, sessionCode: code });
    if (!poll) return { ok: false as const, status: 404, message: 'Poll not found for session' };

    // mark ended
    poll.status = 'ended';
    poll.endedAt = new Date();
    await poll.save();

   const fullPoll: any = await attachVotesToPoll(poll);
// total votes
   const totalVotes = fullPoll.options.reduce(
   (sum: number, option: any) => {
    return sum + (option.voters?.length || 0);
  },
  0
);

const totalParticipants = (session.participants ?? []).filter(
  (p: any) => !String(p.participantId).startsWith('presenter-')
).length;

const engagementRate = totalParticipants > 0
  ? Math.round((totalVotes / totalParticipants) * 100)
  : 0;

console.log('SESSION PARTICIPANTS');
console.log(session.participants);

console.log('TOTAL PARTICIPANTS', totalParticipants);
console.log('TOTAL VOTES', totalVotes);
console.log('ENGAGEMENT RATE', engagementRate);

await PollAnalytics.create({
  pollId: poll._id,
  question: poll.question,
  totalParticipants,
  totalVotes,
  engagementRate
});

    // stop any existing timer for this session
    const t = endTimersBySession.get(code);
    if (t) {
      clearTimeout(t);
      endTimersBySession.delete(code);
    }

    // notify clients
  io.to(roomName(code)).emit('poll_ended', {
   pollId: String(poll._id),
   status: 'ended',
   endsAt: poll.endsAt ? new Date(poll.endsAt).toISOString() : null,
   resultsShared: !!poll.resultsShared
 });
    // emit final results snapshot (still useful for presenter)
    const results = await computeResults(String(poll._id));
    io.to(roomName(code)).emit('poll_results', { pollId: String(poll._id), results });

    return { ok: true as const };
  }

  // -------------------------
  // Create poll (draft)
  // -------------------------
   router.post('/sessions/:code/polls', authMiddleware, async (req: any, res) => {    const code = String(req.params.code ?? '').trim().toUpperCase();
    const question = String(req.body?.question ?? '').trim();
    const optionsRaw = req.body?.options;

    const options = Array.isArray(optionsRaw)
      ? optionsRaw.map((x: any) => String(x ?? '').trim()).filter(Boolean)
      : [];

    if (!code) return res.status(400).json({ message: 'Missing session code' });
    if (!question) return res.status(400).json({ message: 'Question is required' });
    if (options.length < 2) return res.status(400).json({ message: 'At least 2 options required' });

    const session = await SessionModel.findOne({ code }).lean();
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const poll = await PollModel.create({
      sessionCode: code,
      question,
      options: options.map((t: string) => ({ text: t })),
      status: 'draft',
      resultsShared: false,
      ownerId:req.userId
    });

    return res.status(201).json({
      pollId: String(poll._id),
      question: poll.question,
      options: poll.options.map((o: any) => ({ _id: String(o._id), text: o.text }))
    });
  });

  // -------------------------
  // Get poll by id (preview)
  // -------------------------
  router.get('/sessions/:code/polls/:pollId', async (req, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const pollId = String(req.params.pollId ?? '').trim();

    if (!code) return res.status(400).json({ message: 'Missing session code' });
    if (!pollId) return res.status(400).json({ message: 'Missing pollId' });

    const poll: any = await PollModel.findOne({ _id: pollId, sessionCode: code }).lean();
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    return res.json({
      id: String(poll._id),
      question: String(poll.question ?? ''),
      options: (poll.options ?? []).map((o: any) => ({
        _id: String(o._id),
        text: String(o.text ?? '')
      })),
      endsAt: poll.endsAt ? new Date(poll.endsAt).toISOString() : null,
      status: String(poll.status ?? 'draft'),
      resultsShared: !!poll.resultsShared
    });
  });

// -------------------------
// Get ACTIVE/ENDED poll for session (Option B)
// - returns LIVE poll while running
// - returns ENDED poll after timer ends (so users can comment / wait for results share)
// -------------------------
router.get('/sessions/:code/active-poll', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();

  const session: any = await SessionModel.findOne({ code });
  if (!session) return res.status(404).json({ message: 'Session not found' });

  if (!session.activePollId) return res.json({ poll: null });

  let poll: any = await PollModel.findById(session.activePollId);
  if (!poll) return res.json({ poll: null });

  const endsAtMs = poll.endsAt ? new Date(poll.endsAt).getTime() : null;
  const expired = !!endsAtMs && Date.now() > endsAtMs;

  // ✅ If poll is still marked LIVE but time is over, auto-end it (robustness for refreshes)
  if (String(poll.status) === 'live' && expired) {
    await endPollNow(code, String(poll._id));

    // re-fetch after ending
    poll = await PollModel.findById(session.activePollId);
    // session.activePollId may have been cleared by endPollNow
    if (!poll) return res.json({ poll: null });
  }

  // ✅ Option B: return poll even if ENDED, so users can comment / wait for results reveal
  const status = String(poll.status ?? 'draft');
  if (status !== 'live' && status !== 'ended') return res.json({ poll: null });

  return res.json({
    poll: {
      id: String(poll._id),
      question: String(poll.question ?? ''),
      options: (poll.options ?? []).map((o: any) => ({
        _id: String(o._id),
        text: String(o.text ?? '')
      })),
      endsAt: poll.endsAt ? new Date(poll.endsAt).toISOString() : null,
      status,
      resultsShared: !!poll.resultsShared
    }
  });
});

  // -------------------------
  // Vote on a poll
  // -------------------------
  router.post('/polls/:pollId/votes', async (req, res) => {
    const pollId = String(req.params.pollId ?? '').trim();
    const optionId = String(req.body?.optionId ?? '').trim();
    const participantId = String(req.body?.participantId ?? '').trim();

    if (!pollId) return res.status(400).json({ message: 'Missing pollId' });
    if (!optionId) return res.status(400).json({ message: 'Missing optionId' });
    if (!participantId) return res.status(400).json({ message: 'Missing participantId' });

    const poll: any = await PollModel.findById(pollId).lean();
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    // timer enforcement
    const endsAt = poll.endsAt ? new Date(poll.endsAt).getTime() : null;
    if (endsAt && Date.now() > endsAt) {
      return res.status(409).json({ message: 'Voting closed' });
    }

    const optionExists = (poll.options ?? []).some((o: any) => String(o._id) === optionId);
    if (!optionExists) return res.status(400).json({ message: 'Option does not belong to poll' });

    try {
      await VoteModel.create({
        pollId: poll._id,
        sessionCode: poll.sessionCode,
        participantId,
        optionId,
        participantName: req.body?.name ?? 'Guest'
      });
    } catch (e: any) {
      if (e?.code === 11000) return res.status(409).json({ message: 'Already voted' });
      throw e;
    }
  const freshPoll = await PollModel.findById(pollId);
  const fullPoll = await attachVotesToPoll(freshPoll);
  const option = poll.options.find((o: any) => String(o._id) === optionId);

  io.to(roomName(String(poll.sessionCode))).emit('poll_updated', {
  poll: fullPoll 
});

  io.to(roomName(String(poll.sessionCode))).emit('vote_cast', {
  pollId,
  optionId,
  optionText: option?.text ?? '',
  participantId,
  name: req.body?.name ?? 'Guest'
});
    return res.status(201).json({ ok: true });
  });

  // -------------------------
  // Create comment (only after poll ended)
  // -------------------------
 router.post('/polls/:pollId/comments', async (req, res) => {
  const pollId = String(req.params.pollId ?? '').trim();
  const participantId = String(req.body?.participantId ?? '').trim();
  const participantName = String(req.body?.participantName ?? '').trim();
  const text = String(req.body?.text ?? '').trim();

  if (!pollId) return res.status(400).json({ message: 'Missing pollId' });
  if (!participantId) return res.status(400).json({ message: 'Missing participantId' });
  if (!text) return res.status(400).json({ message: 'Comment is required' });

  const poll: any = await PollModel.findById(pollId).lean();
  if (!poll) return res.status(404).json({ message: 'Poll not found' });

  const endsAt = poll.endsAt ? new Date(poll.endsAt).getTime() : null;
  const ended = String(poll.status) === 'ended' || (endsAt && Date.now() > endsAt);
  if (!ended) return res.status(409).json({ message: 'Comments available after poll ends' });

  let doc: any;
  try {
    doc = await CommentModel.create({
      pollId: poll._id,
      sessionCode: poll.sessionCode,
      participantId,
      participantName,
      text
    });
  } catch (e: any) {
    if (e?.code === 11000) return res.status(409).json({ message: 'You already left a comment' });
    throw e;
  }

  const payload = {
    pollId: String(poll._id),
    participantId,
    participantName: String(doc.participantName ?? ''),
    text,
    createdAt: doc.createdAt.toISOString()
  };

  io.to(roomName(String(poll.sessionCode))).emit('poll_comment_created', payload);

  return res.status(201).json({ ok: true });
});

  // -------------------------
  // Get comments (presenter uses this when clicking "See comments")
  // -------------------------
 router.get('/sessions/:code/polls/:pollId/comments', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();
  const pollId = String(req.params.pollId ?? '').trim();

  if (!code) return res.status(400).json({ message: 'Missing session code' });
  if (!pollId) return res.status(400).json({ message: 'Missing pollId' });

  const poll = await PollModel.findOne({ _id: pollId, sessionCode: code }).lean();
  if (!poll) return res.status(404).json({ message: 'Poll not found for session' });

  const comments = await CommentModel.find({ pollId: (poll as any)._id })
    .sort({ createdAt: -1 })
    .lean();

  return res.json({
    comments: comments.map((c: any) => ({
      participantId: String(c.participantId ?? ''),
      participantName: String(c.participantName ?? ''),
      text: String(c.text ?? ''),
      createdAt: new Date(c.createdAt).toISOString()
    }))
  });
});

  // -------------------------
  // Start poll (live + schedule auto end)
  // -------------------------
  router.post('/sessions/:code/polls/:pollId/start', async (req, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const pollId = String(req.params.pollId ?? '').trim();

    const durationSec = Math.max(10, Math.min(600, Number(req.body?.durationSec ?? 60)));

    const session = await SessionModel.findOne({ code });
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const poll: any = await PollModel.findOne({ _id: pollId, sessionCode: code });
    if (!poll) return res.status(404).json({ message: 'Poll not found for session' });

    // If there was another active poll timer, clear it
    const existing = endTimersBySession.get(code);
    if (existing) {
      clearTimeout(existing);
      endTimersBySession.delete(code);
    }

    poll.status = 'live';
    poll.startedAt = new Date();
    poll.durationSec = durationSec;
    poll.endsAt = new Date(Date.now() + durationSec * 1000);

    // IMPORTANT: results are NOT shared by default
    poll.resultsShared = false;

    await poll.save();

    session.activePollId = poll._id;
    await session.save();

    const payload = {
      id: String(poll._id),
      question: poll.question,
      options: poll.options.map((o: any) => ({ _id: String(o._id), text: o.text })),
      endsAt: poll.endsAt ? poll.endsAt.toISOString() : null,
      resultsShared: !!poll.resultsShared
    };

    io.to(roomName(code)).emit('poll_started', payload);

    // ✅ Auto-end after durationSec (in-memory)
    const timeout = setTimeout(async () => {
      try {
        const s = await SessionModel.findOne({ code }).lean();
        if (!s) return;
        if (String(s.activePollId ?? '') !== String(poll._id)) return;

        await endPollNow(code, String(poll._id));
      } catch (e) {
        console.error('auto end poll failed', e);
      }
    }, durationSec * 1000);

    endTimersBySession.set(code, timeout);

    return res.json({ ok: true, poll: payload });
  });

  // -------------------------
  // Manual END poll now
  // -------------------------
  router.post('/sessions/:code/polls/:pollId/end', async (req, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const pollId = String(req.params.pollId ?? '').trim();

    const out = await endPollNow(code, pollId);
    if (!out.ok) return res.status(out.status).json({ message: out.message });

    return res.json({ ok: true });
  });
  router.post('/sessions/:code/polls/:pollId/share-results', async (req, res) => {
  const code = String(req.params.code ?? '').trim().toUpperCase();
  const pollId = String(req.params.pollId ?? '').trim();

  const poll: any = await PollModel.findOne({ _id: pollId, sessionCode: code });
  if (!poll) return res.status(404).json({ message: 'Poll not found for session' });

  // Only allow after ended
  const endsAt = poll.endsAt ? new Date(poll.endsAt).getTime() : null;
  const ended = String(poll.status) === 'ended' || (endsAt && Date.now() > endsAt);
  if (!ended) return res.status(409).json({ message: 'Can share results only after poll ends' });

  if (poll.resultsShared) return res.json({ ok: true, already: true });

  poll.resultsShared = true;
  await poll.save();

  io.to(roomName(code)).emit('results_shared', { pollId: String(poll._id) });

  return res.json({ ok: true });
});

router.post('/polls/save/:pollId', authMiddleware, async (req, res) => {

  const pollId = req.params.pollId;
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

 await SavedPollModel.updateOne(
  { userId, pollId },
  { $set: { userId, pollId } },
  { upsert: true }
);

  return res.json({ ok: true });

});

router.get('/polls/my', authMiddleware, async (req: any, res) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // ✅ 1. Get saved poll IDs
    const saved = await SavedPollModel.find({ userId });

    const pollIds = saved.map(s => s.pollId);

    // ✅ 2. Get actual polls, latest first
    const polls = await PollModel.find({
     _id: { $in: pollIds }
     }).sort({ createdAt: -1 });

    // ✅ 3. Attach votes + participants
    const fullPolls = await Promise.all(
      polls.map(p => attachVotesToPoll(p))
    );

    return res.json({ polls: fullPolls });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Failed to load polls' });
  }
});
router.delete('/polls/:id', authMiddleware, async (req:any,res)=>{

 const userId = req.userId;
 const pollId = req.params.id;

 const result = await SavedPollModel.findOneAndDelete({
   userId,
   pollId
 });

 if(!result){
   return res.status(404).json({message:'Not found in saved polls'});
 }

 res.json({success:true});
});

return router;
}