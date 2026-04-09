import { CommonModule } from '@angular/common';
import {
 Component,
 ElementRef,
 Input,
 Output,
 EventEmitter,
 OnChanges,
 OnDestroy,
 SimpleChanges,
 ViewChild
} from '@angular/core';
import Chart from 'chart.js/auto';

type Row = {
  optionId: string;   // ✅ ADD THIS (fixes error)
  text: string;
  count: number;
  percent?: number;
  color?: string;
  voters?: any[];
};

@Component({
 standalone: true,
 selector: 'app-results-chart',
 imports: [CommonModule],
 styles: [`
 :host ::ng-deep canvas {
  cursor: pointer;
}
 .wrap{
  border:1px solid rgba(255,255,255,0.14);
  background:rgba(255,255,255,0.06);
  border-radius:18px;
  padding:14px 16px;
  backdrop-filter:blur(10px);
 }

 .head{
  display:flex;
  justify-content:space-between;
  gap:12px;
  flex-wrap:wrap;
  align-items:center;
  margin-bottom:10px;
 }

 .title{
  font-weight:1000;
  font-size:16px;
 }

 .meta{
  opacity:.75;
  font-weight:800;
 }

 .canvasWrap{
  height:380px;
 }

 canvas{
  width:100%!important;
  height:100%!important;
 }
 `],
 template:`
 <div class="wrap">

  <div class="head">
   <div class="title">Live results</div>
   <div class="meta">Total votes: <b>{{totalVotes()}}</b></div>
  </div>

  <div class="canvasWrap">
   <canvas #canvas></canvas>
  </div>

 </div>
 `
})
export class ResultsChartComponent implements OnChanges, OnDestroy{

 @Input({required:true}) rows:Row[]=[];
 @Input() highlightedOption: string | null = null;   // ✅ for highlight
 @Input() version: number = 0;
 @Output() hoverOption = new EventEmitter<any>();    // ✅ for side panel
 @ViewChild('canvas',{static:true})
 canvas!:ElementRef<HTMLCanvasElement>;

 private chart:Chart|null=null;

 totalVotes(){
  return (this.rows ?? [])
   .reduce((s,r)=> s + Number(r?.count ?? 0),0);
 }

 ngOnChanges(changes: SimpleChanges) {
  if (changes['rows'] || changes['highlightedOption'] || changes['version']) {
    this.render();
  }
}

private render() {
  const el = this.canvas.nativeElement;

  const rows = this.rows ?? [];
  const labels = rows.map(r => r.text);
  const data = rows.map(r => Number(r.count ?? 0));

  const fallback = [
    '#ef4444','#3b82f6','#068e38','#f8bd57','#a855f7',
    '#06b6d4','#f97316','#14b8a6','#e11d48','#84cc16'
  ];

  // 🎨 base colors
  const baseColors = rows.map((r, i) =>
    r.color ?? fallback[i % fallback.length]
  );

  // 🎯 highlighted index
  const highlightedIndex = rows.findIndex(
    r => r.optionId === this.highlightedOption
  );

  // 🌗 background colors (dim others)
const backgroundColors = rows.map((_, i) => {
  if (i === highlightedIndex) {
    return baseColors[i]; // normal color
  }

  // dim ALL others strongly
  return this.highlightedOption ? baseColors[i] + '33' : baseColors[i];
});

  // 🟩 borders
  const borderWidth = rows.map((_, i) =>
    i === highlightedIndex ? 4 : 0
  );

  const borderColor = rows.map((_, i) =>
    i === highlightedIndex ? baseColors[i] : 'transparent'
  );

  // 🔥 UPDATE existing chart
  if (this.chart) {
    this.chart.data = {
      labels,
      datasets: [
        {
          label: 'Votes',
          data,
          backgroundColor: backgroundColors,
          borderWidth,
          borderColor,
          borderRadius: 14,
           barThickness: 44,
          hoverBackgroundColor: backgroundColors,
        }
      ]
    };

    this.chart.update();
    return;
  }

  // 🆕 CREATE chart
  this.chart = new Chart(el, {
    type: 'bar',

    data: {
      labels,
      datasets: [
        {
          label: 'Votes',
          data,
          backgroundColor: backgroundColors,
          borderWidth,
          borderColor,
          borderRadius: 14,
          barThickness: 44,
          hoverBackgroundColor: backgroundColors,
        }
      ]
    },

    plugins: [
      {
        id: 'glowEffect',
        beforeDraw: (chart: any) => {
          const ctx = chart.ctx;

          chart.data.datasets.forEach((_: any, i: number) => {
            const meta = chart.getDatasetMeta(i);

            meta.data.forEach((bar: any, index: number) => {
              const isHighlighted =
                rows[index]?.optionId === this.highlightedOption;

              if (isHighlighted) {
                ctx.save();

                ctx.shadowColor = baseColors[index]; // ✅ SAME color
                ctx.shadowBlur = 40;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 0;

                bar.draw(ctx);

                ctx.restore();
              }
            });
          });
        }
      }
    ],

    options: {
      responsive: true,
      maintainAspectRatio: false,

      animation: {
        duration: 600,
        easing: 'easeOutQuart'
      },

      onHover: (event, elements) => {
        if (!elements.length) {
          this.hoverOption.emit(null);
          return;
        }

        const index = elements[0].index;
        this.hoverOption.emit(rows[index]);
      },

      plugins: {
        legend: { display: false },

        tooltip: {
          callbacks: {
            label: (ctx) => {
              const v = Number(ctx.raw ?? 0);

              const total = Math.max(
                1,
                data.reduce((s, x) => s + Number(x ?? 0), 0)
              );

              const pct = Math.round((v / total) * 100);

              return ` ${v} vote(s) • ${pct}%`;
            }
          }
        }
      },

      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: 'rgba(232,236,255,0.78)',
            font: { weight: 'bold' }
          }
        },

        y: {
          beginAtZero: true,
          grid: { color: 'rgba(232,236,255,0.10)' },
          ticks: {
            color: 'rgba(232,236,255,0.65)',
            precision: 0,
            stepSize: 1
          }
        }
      }
    }
  });
}

 ngOnDestroy(){
  if(this.chart){
   this.chart.destroy();
   this.chart=null;
  }
 }

}