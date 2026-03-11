import { Router } from 'express';
import PDFDocument from 'pdfkit';

import { PollModel } from '../models/poll.model';
import { VoteModel } from '../models/vote.model';

const router = Router();

router.get('/poll/:id', async (req, res) => {

 const poll = await PollModel.findById(req.params.id);

 if (!poll) {
   return res.status(404).json({ message: 'Poll not found' });
 }

 const votes = await VoteModel.aggregate([
   { $match: { pollId: poll._id } },
   { $group: { _id: '$optionId', count: { $sum: 1 } } }
 ]);

 const doc = new PDFDocument();

 res.setHeader('Content-Type', 'application/pdf');
 res.setHeader('Content-Disposition', 'attachment; filename=poll-results.pdf');

 doc.pipe(res);

 doc.fontSize(20).text('PulseLive Poll Results');

 doc.moveDown();

 doc.fontSize(16).text(poll.question);

 doc.moveDown();

 votes.forEach(v => {
   doc.text(`Option ${v._id}: ${v.count} votes`);
 });

 doc.end();

});

export default router;