import { Component, Input, OnChanges } from '@angular/core';
import { PollOption } from '../../../../models/poll.models';

@Component({
  selector: 'app-engagement-summary',
  templateUrl: './engagement-summary.component.html',
  standalone: true
})
export class EngagementSummaryComponent implements OnChanges {

  @Input() data: any[] = [];
 
  avg = 0;
  total = 0;
  viral = 0;

  bestPoll: any = null;
  worstPoll: any = null;

  ngOnChanges() {
    if (!this.data.length) return;

    this.total = this.data.length;

    this.avg = Math.round(
      this.data.reduce((s, d) => s + d.engagementRate, 0) / this.total
    );

    this.viral = this.data.filter(d => d.engagementRate >= 80).length;
    this.bestPoll = [...this.data]
  .sort((a, b) => b.engagementRate - a.engagementRate)[0];

this.worstPoll = [...this.data]
  .sort((a, b) => a.engagementRate - b.engagementRate)[0];
  }
}