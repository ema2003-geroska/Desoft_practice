import { Injectable } from '@angular/core';
import { PollOption} from '../models/poll.models';
@Injectable({
  providedIn: 'root'
})
export class EngagementService {

  getBestAndWorst(options: PollOption[]) {
    if (!options?.length) {
      return { best: null, worst: null };
    }

    let best = options[0];
    let worst = options[0];

    for (const opt of options) {
      if (opt.votes > best.votes) best = opt;
      if (opt.votes < worst.votes) worst = opt;
    }

    return { best, worst };
  }

  calculatePercentage(votes: number, totalVotes: number): number {
    if (!totalVotes) return 0;
    return Math.round((votes / totalVotes) * 100);
  }
}