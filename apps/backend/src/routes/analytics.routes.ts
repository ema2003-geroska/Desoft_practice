import express from 'express';
import PollAnalytics from '../models/poll-analytics.model';

const router = express.Router();

router.get('/engagement', async (_req, res) => {
  try {
    const analytics = await PollAnalytics
      .find()
      .sort({ createdAt: -1 });

    res.json(analytics);
  } catch (e) {
    res.status(500).json({
      message: 'Failed to fetch analytics'
    });
  }
});

export default router;