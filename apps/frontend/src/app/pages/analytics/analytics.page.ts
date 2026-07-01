import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnalyticsApiService } from '../../core/analytics-api.service';
import { firstValueFrom, interval } from 'rxjs';
import { SocketService } from '../../core/socket.service';
import { ActivatedRoute } from '@angular/router';

type PredictionLevel =
  | 'high'
  | 'medium'
  | 'low';

type TrendDirection =
  | 'Increasing'
  | 'Decreasing'
  | 'Stable';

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
    private analyticsApi: AnalyticsApiService,
    private socketService: SocketService,
    private route: ActivatedRoute

  ) {}

 async ngOnInit() {
  this.socketService.connect();

  const sessionCode = localStorage.getItem('sessionCode')!;
  const participantId = localStorage.getItem('participantId')!;

  this.socketService.joinSession(sessionCode, participantId);

  await this.loadAnalytics();

  this.socketService.on('vote_cast', () => {
    this.loadAnalytics();
  });

  this.socketService.on('poll_updated', () => {
    this.loadAnalytics();
  });

  this.socketService.on('poll_ended', () => {
    this.loadAnalytics();
  });
}

async loadAnalytics() {
  const data = await firstValueFrom(
    this.analyticsApi.getEngagementAnalytics()
  );

  this.analytics.set(
    (data || []).map((poll: any) => ({
      ...poll,
      engagementRate: poll.engagementRate ?? 0,
      prediction: this.predictPollPerformance(poll.engagementRate ?? 0)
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
trendHighest = computed(() => {

  const trend = this.votingTrend();

  if (!trend.length) return 0;

  return Math.max(
    ...trend.map(t => t.engagement)
  );
});

trendLowest = computed(() => {

  const trend = this.votingTrend();

  if (!trend.length) return 0;

  return Math.min(
    ...trend.map(t => t.engagement)
  );
});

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
    return 'Audience participation trends are extremely strong. Future polls are likely to maintain high interaction.';
  }

  if (avg >= 50) {
    return 'Audience engagement is stable. More concise or interactive polls may improve response rates.';
  }

  return 'Audience engagement is currently below optimal levels. Consider improving poll timing or question clarity.';
});

  predictionStatus = computed(() => {

  const avg = this.averageEngagement();

  if (avg >= 80) {
    return 'Excellent';
  }

  if (avg >= 50) {
    return 'Good';
  }

  return 'Needs Improvement';
});
  votingTrend = computed(() => {

  const polls = this.analytics();

  if (!polls.length) return [];

  const sorted = [...polls].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
  );

  return sorted.map((p, index) => ({
    label: `Poll ${index + 1}`,
    engagement: p.engagementRate,
    date: new Date(p.createdAt).toLocaleDateString(),
  }));
});
trendDirection = computed<TrendDirection>(() => {

  const trend = this.votingTrend();

  if (trend.length < 2) {
    return 'Stable';
  }

  let increases = 0;
  let decreases = 0;

  for (let i = 1; i < trend.length; i++) {

    if (trend[i].engagement > trend[i - 1].engagement) {
      increases++;
    }

    if (trend[i].engagement < trend[i - 1].engagement) {
      decreases++;
    }
  }

  if (increases > decreases) {
    return 'Increasing';
  }

  if (decreases > increases) {
    return 'Decreasing';
  }

  return 'Stable';
});
trendDirectionMap = {
  Increasing: '📈 Increasing',
  Decreasing: '📉 Decreasing',
  Stable: '➡️ Stable',
} as const;

trendAverage = computed(() => {

  const trend = this.votingTrend();

  if (!trend.length) return 0;

  const total = trend.reduce(
    (sum, t) => sum + t.engagement,
    0
  );

  return Math.round(total / trend.length);
});

chartPoints = computed(() => {

  const data = this.votingTrend();

  if (!data.length) return [];

  const max = 100;

  const chartStartX = 50;   // pushes first point right
  const chartEndX = 280;

  const height = 80;
  const paddingTop = 10;

  const widthStep =
    (chartEndX - chartStartX) /
    (data.length - 1 || 1);

  return data.map((d, i) => ({

    x:
      data.length === 1
        ? (chartStartX + chartEndX) / 2
        : chartStartX + i * widthStep,

    y:
      paddingTop +
      (height - (d.engagement / max) * height),

    value: d.engagement
  }));
});

chartPath = computed(() => {

  const points = this.chartPoints();
  if (!points.length) return '';

  return points.reduce((acc, p, i) => {
    return acc + (i === 0
      ? `M ${p.x} ${p.y}`
      : ` L ${p.x} ${p.y}`);
  }, '');
});
audienceHealthScore = computed(() => {

  const avg = this.averageEngagement();

  const trendBonus =
    this.trendDirection() === 'Increasing'
      ? 10
      : this.trendDirection() === 'Stable'
      ? 5
      : 0;

  return Math.min(100, avg + trendBonus);
});
nextPollForecast = computed(() => {

  const polls = this.analytics();

  if (polls.length === 0) {
    return 0;
  }

  const last3 = polls
    .slice(-3)
    .map(p => p.engagementRate);

  const avg =
    last3.reduce((a,b) => a+b, 0) /
    last3.length;

  return Math.round(avg);
});
}