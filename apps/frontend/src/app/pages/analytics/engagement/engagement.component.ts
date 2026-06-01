import { Component, OnInit } from '@angular/core';
import { AnalyticsApiService } from '../../../core/analytics-api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-engagement',
  templateUrl: './engagement.component.html',
  standalone: true,
  imports: [CommonModule]
})
export class EngagementComponent implements OnInit {

  data: any[] = [];

  averageEngagement = 0;
  mostEngagingPoll = '';
  highestEngagement = 0;

  constructor(private analyticsService: AnalyticsApiService) {}

  ngOnInit() {
    this.analyticsService.getEngagementAnalytics()
      .subscribe((res: any[]) => {

        this.data = res;

        if (!res.length) return;

        const total = res.reduce(
          (sum, poll) => sum + poll.engagementRate,
          0
        );

        this.averageEngagement = Math.round(total / res.length);

        const bestPoll = [...res].sort(
          (a, b) => b.engagementRate - a.engagementRate
        )[0];

        this.mostEngagingPoll = bestPoll.question;
        this.highestEngagement = bestPoll.engagementRate;
      });
  }
}