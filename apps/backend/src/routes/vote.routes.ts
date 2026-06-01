import { Router } from 'express';
import { VoteModel } from '../models/vote.model';
import { PollModel } from '../models/poll.model';
import { attachVotesToPoll } from '../utils/poll.utils';

const router = Router();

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