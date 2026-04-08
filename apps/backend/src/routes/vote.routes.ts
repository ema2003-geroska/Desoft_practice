import { Router } from 'express';
import { VoteModel } from '../models/vote.model';
import { PollModel } from '../models/poll.model';
import { attachVotesToPoll } from '../utils/poll.utils';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/:pollId/votes', async (req, res) => {

    const pollId = req.params.pollId;
    const { optionId, participantId, name, sessionCode } = req.body;

    if (!pollId || !optionId || !participantId || !sessionCode) {
      return res.status(400).json({ message: 'Missing fields' });
    }

const vote = await VoteModel.create({
  pollId,
  optionId,
  participantId,
  participantName: name || 'Guest',
  sessionCode
});

   // 🔥 get poll + option text
const poll = await PollModel.findById(pollId);
const option = poll?.options.find(
  (o: any) => String(o._id) === String(optionId)
);

// 🔥 attach full poll
const fullPoll = await attachVotesToPoll(poll);

// 🔥 socket
const io = req.app.get('io');

// ✅ MAIN UPDATE (chart)
io.to(`session:${sessionCode}`).emit('poll:update', fullPoll);

// ✅ NEW: vote animation event
io.to(`session:${sessionCode}`).emit('vote_cast', {
  participantId,
  name: name || 'Guest',
  optionId,
  optionText: option?.text || ''
})});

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
router.delete('/:id', authMiddleware, async (req:any,res)=>{

 const poll = await PollModel.findOneAndDelete({
   _id: req.params.id,
   createdBy: req.userId
 });

 if(!poll){
   return res.status(404).json({message:'Not found'});
 }

 res.json({success:true});
});

export default router;