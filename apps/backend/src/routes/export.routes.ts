import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { PollModel } from '../models/poll.model';
import { attachVotesToPoll } from '../utils/poll.utils';

const router = Router();

router.get('/poll/:id', async (req, res) => {

 const poll = await PollModel.findById(req.params.id);

 if (!poll) {
   return res.status(404).json({ message: 'Poll not found' });
 }

const fullPoll = await attachVotesToPoll(poll);

 const doc = new PDFDocument();

 res.setHeader('Content-Type', 'application/pdf');
 res.setHeader('Content-Disposition', 'attachment; filename=poll-results.pdf');

 doc.pipe(res);

 doc.fontSize(20).text('PulseLive Poll Results');
 doc.moveDown();
 doc.fontSize(16).text(fullPoll.question);
 doc.moveDown();

 fullPoll.options.forEach((opt: any) => {
   doc.text(`${opt.text}: ${opt.votes} votes`);
 });

 doc.end();
});

export default router;