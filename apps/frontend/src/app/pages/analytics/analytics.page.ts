import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnalyticsApiService } from '../../core/analytics-api.service';
import { firstValueFrom } from 'rxjs';

type PredictionLevel =
  | 'high'
  | 'medium'
  | 'low';

@Component({
  standalone: true,
  selector: 'app-analytics',
  imports: [CommonModule],
  templateUrl: './analytics.page.html',
  styleUrls: ['./analytics.page.css']
})
export class AnalyticsPage implements OnInit {

  analytics = signal<any[]>([]);

  constructor(
    private analyticsApi: AnalyticsApiService
  ) {}

  async ngOnInit() {

    const data = await firstValueFrom(
      this.analyticsApi.getEngagementAnalytics()
    );

    // ✅ ADD PREDICTION TO EACH POLL
   this.analytics.set(
  (data || []).map((poll: any) => ({
    ...poll,
    engagementRate: poll.engagementRate ?? 0,

    prediction: this.predictPollPerformance(
      poll.engagementRate ?? 0
    ) ?? {
      level: 'low',
      label: 'No Data',
      confidence: 0,
      recommendation: ''
    }
  }))
);
  }

  // =====================================================
  // PREDICTION ENGINE
  // =====================================================

  predictPollPerformance(engagement: number) {

    if (engagement >= 80) {
      return {
        level: 'high' as PredictionLevel,
        label: 'High Engagement Expected',
        confidence: 92,
        recommendation: 'Audience interaction is excellent.'
      };
    }

    if (engagement >= 50) {
      return {
        level: 'medium' as PredictionLevel,
        label: 'Moderate Engagement Expected',
        confidence: 68,
        recommendation: 'Try shorter or more engaging questions.'
      };
    }

    return {
      level: 'low' as PredictionLevel,
      label: 'Low Engagement Risk',
      confidence: 40,
      recommendation: 'Audience participation appears weak.'
    };
  }

  // =====================================================
  // BASIC STATS
  // =====================================================

  totalPolls = computed(() =>
    this.analytics().length
  );

  bestPoll = computed(() => {

  return [...this.analytics()]
    .sort((a, b) => {

      if (b.engagementRate !== a.engagementRate) {
        return b.engagementRate - a.engagementRate;
      }

      return b.totalVotes - a.totalVotes;
    })[0];
});
worstPoll = computed(() => {

  return [...this.analytics()]
    .sort((a, b) => {

      if (a.engagementRate !== b.engagementRate) {
        return a.engagementRate - b.engagementRate;
      }

      return a.totalVotes - b.totalVotes;
    })[0];
});
viralPolls = computed(() => {

  return this.analytics().filter(
    p => p.engagementRate >= 80
  ).length;
});
highEngagement = computed(() =>
  this.analytics().filter(
    p => p.engagementRate >= 80
  ).length
);

mediumEngagement = computed(() =>
  this.analytics().filter(
    p =>
      p.engagementRate >= 50 &&
      p.engagementRate < 80
  ).length
);

lowEngagement = computed(() =>
  this.analytics().filter(
    p => p.engagementRate < 50
  ).length
);

rankedPolls = computed(() => {

  return [...this.analytics()]
    .sort((a, b) => {

      if (b.engagementRate !== a.engagementRate) {
        return b.engagementRate - a.engagementRate;
      }

      return b.totalVotes - a.totalVotes;
    });
});

  averageEngagement = computed(() => {

    if (this.analytics().length === 0) {
      return 0;
    }

    const total = this.analytics().reduce(
      (sum, poll) =>
        sum + poll.engagementRate,
      0
    );

    return Math.round(
      total / this.analytics().length
    );
  });

  // =====================================================
  // TREND INSIGHT
  // =====================================================

  trendInsight() {

    const polls = this.analytics();

    if (!polls.length) {
      return 'No analytics available yet.';
    }

    const high = polls.filter(
      p => p.engagementRate >= 80
    ).length;

    const medium = polls.filter(
      p =>
        p.engagementRate >= 50 &&
        p.engagementRate < 80
    ).length;

    const low = polls.filter(
      p => p.engagementRate < 50
    ).length;

    if (high >= medium && high >= low) {
      return 'Most polls achieved high engagement.';
    }

    if (medium >= high && medium >= low) {
      return 'Most polls achieved moderate engagement.';
    }

    return 'Several polls showed low participant interaction.';
  }

  // =====================================================
  // PREDICTION ANALYTICS
  // =====================================================

  highPredictionRate = computed(() => {

    const polls = this.analytics();

    if (!polls.length) {
      return 0;
    }

    const high = polls.filter(
      p => p.prediction.level === 'high'
    ).length;

    return Math.round(
      (high / polls.length) * 100
    );
  });

  predictionInsight = computed(() => {

    const avg = this.averageEngagement();

    if (avg >= 80) {
      return `
        Audience participation trends are extremely strong.
        Future polls are likely to maintain high interaction.
      `;
    }

    if (avg >= 50) {
      return `
        Audience engagement is stable.
        More concise or interactive polls may improve response rates.
      `;
    }

    return `
      Audience engagement is currently below optimal levels.
      Consider improving poll timing or question clarity.
    `;
  });
}