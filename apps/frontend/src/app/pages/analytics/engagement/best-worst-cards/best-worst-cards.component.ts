import { Component, Input, OnChanges } from '@angular/core';
import { PollOption, BestWorstResult} from '../../../../models/poll.models';
import { EngagementService } from '../../../../core/engagement.service';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-best-worst-cards',
  templateUrl: './best-worst-cards.component.html',
  styleUrls: ['./best-worst-cards.component.css'],
  imports: [CommonModule]
})
export class BestWorstCardsComponent implements OnChanges {

  @Input() options: PollOption[] = [];

  result: BestWorstResult = { best: null, worst: null };

  constructor(private engagementService: EngagementService) {}

  ngOnChanges(): void {
    this.result = this.engagementService.getBestAndWorst(this.options);
  }
}