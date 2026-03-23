import { Router } from 'express';
import { VoteModel } from '../models/vote.model';
import { PollModel } from '../models/poll.model';
import { attachVotesToPoll } from '../utils/poll.utils';

const router = Router();

router.post('/:pollId/votes', async (req, res) => {
  try {
    const pollId = req.params.pollId;
    const { optionId, participantId, name, sessionCode } = req.body;

    if (!pollId || !optionId || !participantId || !sessionCode) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    await VoteModel.create({
      pollId,
      optionId,
      participantId,
      participantName: name || 'Guest',
      sessionCode
    });

    const poll = await PollModel.findById(pollId);
    const fullPoll = await attachVotesToPoll(poll);

    const io = req.app.get('io');
    io.to(`session:${sessionCode}`).emit('poll:update', fullPoll);

    res.json({ success: true });

  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Vote failed' });
  }
});

// ✅ CORRECT PLACE
router.get('/last/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const poll = await PollModel.findOne({ sessionCode: code })
      .sort({ createdAt: -1 });

    // ✅ ALWAYS return valid JSON
    return res.json({
      poll: poll ?? null
    });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ poll: null });
  }
});

export default router;