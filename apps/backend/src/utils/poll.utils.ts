import { VoteModel } from '../models/vote.model';

export async function attachVotesToPoll(poll: any) {

  const votes = await VoteModel.find({ pollId: poll._id });

  const optionMap = new Map();

  for (const opt of poll.options) {
    optionMap.set(String(opt._id), {
      ...opt.toObject(),
      votes: 0,
      voters: []
    });
  }

  for (const v of votes) {
    const opt = optionMap.get(String(v.optionId));
    if (!opt) continue;

    opt.votes += 1;

    opt.voters.push({
      name: v.participantName, // ✅ FIXED
      participantId: v.participantId
    });
  }

  poll.options = Array.from(optionMap.values());

  return poll;
}