import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import Chart from 'chart.js/auto';

type Row = { text: string; count: number; percent?: number; color?: string };

@Component({
  standalone: true,
  selector: 'app-results-pie',
  imports: [CommonModule],
  styles: [`
    .wrap {
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.06);
      border-radius: 18px;
      padding: 14px 16px;
      backdrop-filter: blur(10px);
    }
    .head {
      display:flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 10px;
    }
    .title { font-weight: 1000; font-size: 16px; }
    .meta { opacity: 0.75; font-weight: 800; }
    .canvasWrap { height: 380px; }
    canvas { width: 100% !important; height: 100% !important; }
  `],
  template: `
    <div class="wrap">
      <div class="head">
        <div class="title">Live distribution</div>
        <div class="meta">Total votes: <b>{{ totalVotes() }}</b></div>
      </div>

      <div class="canvasWrap">
        <canvas #canvas></canvas>
      </div>
    </div>
  `
})
export class ResultsPieComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) rows: Row[] = [];

  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  totalVotes() {
    return (this.rows ?? []).reduce((s, r) => s + Number(r?.count ?? 0), 0);
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this.render();
  }

  private render() {
    const el = this.canvas.nativeElement;

    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }

    const rows = this.rows ?? [];
    const labels = rows.map(r => r.text);
    const data = rows.map(r => Number(r.count ?? 0));

    const fallback = ['#ef4444','#3b82f6','#068e38', '#f8bd57', '#a855f7',
    '#06b6d4', '#f97316', '#14b8a6', '#e11d48', '#84cc16'];
    const colors = rows.map((r, i) => r.color ?? fallback[i % fallback.length]);

    this.chart = new Chart(el, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderColor: 'rgba(7,11,22,0.75)',
          borderWidth: 4,
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%', // ✅ modern donut look
        animation: { duration: 250 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: 'rgba(232,236,255,0.78)',
              boxWidth: 14,
              boxHeight: 14,
              padding: 14,
              font: { weight: 'bold' }
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = Number(ctx.raw ?? 0);
                const total = Math.max(1, data.reduce((s, x) => s + Number(x ?? 0), 0));
                const pct = Math.round((v / total) * 100);
                return ` ${v} vote(s) • ${pct}%`;
              }
            }
          }
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  }
}