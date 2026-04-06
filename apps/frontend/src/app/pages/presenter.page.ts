import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal, ElementRef, ViewChild, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getParticipantId } from '../core/participant-id';
import { PollApiService } from '../core/poll-api.service';
import { RealtimeService } from '../core/realtime.service';
import { SessionApiService } from '../core/session-api.service';
import { ResultsChartComponent } from '../shared/results-chart.component';
import { ResultsPieComponent } from '../shared/results-pie.component';
import { AuthApiService } from '../core/auth-api.service';
import toast from "react-hot-toast";

type ResultRow = { optionId: string; text: string; count: number; percent: number };

@Component({
  standalone: true,
  selector: 'app-presenter',
  imports: [CommonModule, ResultsChartComponent, ResultsPieComponent],
  styles: [`
    .page {
      min-height: 100vh;
      padding: 26px;
      background: radial-gradient(1200px 600px at 20% 10%, rgba(124,92,255,0.25), transparent),
                  radial-gradient(900px 500px at 80% 20%, rgba(34,197,94,0.16), transparent),
                  #070b16;
      color: #e8ecff;
    }

    .top {
      display:flex;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 18px;
    }

    .brand { font-weight: 900; font-size: 20px; letter-spacing: 0.3px; }
    .meta { display:flex; gap:10px; flex-wrap:wrap; justify-content:flex-end; }

    .chip {
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.25);
      padding: 10px 12px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 14px;
    }

    .question {
      font-size: 44px;
      line-height: 1.08;
      font-weight: 1000;
      margin: 12px 0 18px;
      max-width: 1100px;
    }

    .muted { opacity: 0.75; font-weight: 800; }

    .toolbar {
      display:flex;
      gap:10px;
      flex-wrap:wrap;
      align-items:center;
      margin: 10px 0 16px;
      width: 100%;
    }

    .btn {
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(255,255,255,0.08);
      color: #e8ecff;
      padding: 10px 12px;
      border-radius: 12px;
      font-weight: 900;
      cursor: pointer;
      user-select: none;
      transition: background .15s ease, border-color .15s ease, transform .15s ease;
    }
    .btn:hover { transform: translateY(-1px); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; transform:none; }

    .btn.active {
      border-color: rgba(124,92,255,0.80);
      background: rgba(124,92,255,0.28);
      box-shadow: 0 0 0 1px rgba(124,92,255,0.18) inset;
    }

    .sectionCard {
      margin-top: 16px;
      border:1px solid rgba(255,255,255,0.14);
      border-radius:16px;
      padding:14px;
      background: rgba(255,255,255,0.06);
    }

    .participantsGrid {
      margin-top: 10px;
      display: grid;
      gap: 10px;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    }

    .participantItem {
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(0,0,0,0.22);
      border: 1px solid rgba(255,255,255,0.10);
      font-weight: 800;
    }

    .participantMeta {
      font-size: 12px;
      opacity: 0.7;
      margin-top: 4px;
      font-weight: 700;
    }
    .voter{
     background:#1e293b;
     padding:4px 8px;
     border-radius:8px;
     font-size:12px;
     margin-right:5px;
    }

    .exportCard {
      width: 100%;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.06);
      border-radius: 18px;
      padding: 16px;
      margin-top: 16px;
      box-sizing: border-box;
    }

    .exportHeader {
      display:flex;
      justify-content:space-between;
      gap:16px;
      align-items:flex-start;
      flex-wrap:wrap;
      margin-bottom:14px;
    }

    .exportMeta {
      display:grid;
      gap:6px;
      justify-items:end;
      text-align:right;
      font-size: 13px;
      font-weight: 800;
      opacity: 0.82;
    }

    .exportTitle {
      font-size: 42px;
      line-height: 1.08;
      font-weight: 1000;
      margin: 0;
      flex: 1 1 600px;
      min-width: 280px;
    }

    .successMsg{
      margin-top:10px;
      color:#3ecf8e;
      font-weight:700;
     }
     .modalBackdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  display: flex;
  justify-content: center;
  align-items: center;

  background: rgba(0,0,0,0.6);
  z-index: 9999; 
}

.modal {
  background: #0f172a;
  padding: 24px;
  border-radius: 16px;
  text-align: center;
  width: 320px;

  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
}

.chart-container {
  min-height: 300px;
}
.voteFeed {
  position: fixed;
  top: 80px;
  right: 20px;
  display: grid;
  gap: 8px;
  z-index: 9999;
}

.voteToast {
  background: rgba(30, 41, 59, 0.95);
  border: 1px solid rgba(124,92,255,0.6);
  padding: 10px 14px;
  border-radius: 12px;
  font-weight: 800;
  animation: slideIn 0.2s ease;
}
.sidePanel {
  position: fixed;
  right: 20px;
  top: 160px;
  width: 220px;
  background: rgba(15,23,42,0.95);
  border: 1px solid rgba(124,92,255,0.4);
  border-radius: 16px;
  padding: 14px;
  z-index: 1000;
}

.sidePanel {
  position: fixed;
  right: 20px;
  top: 120px;
  width: 240px;

  padding: 16px;
  border-radius: 16px;

  background: linear-gradient(
    135deg,
    rgba(20, 30, 60, 0.95),
    rgba(10, 15, 30, 0.95)
  );

  border: 1px solid rgba(255, 255, 255, 0.12);

  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(14px);

  animation: slideIn 0.3s ease;
}

.sidePanel h3 {
  margin: 0 0 10px;
  font-size: 16px;
  font-weight: 900;
}

.voterItem {
  padding: 6px 10px;
  margin-top: 6px;

  border-radius: 10px;

  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.08);

  font-weight: 700;
  font-size: 13px;

  transition: 0.2s;
}

.voterItem:hover {
  background: rgba(255,255,255,0.12);
  transform: translateX(4px);
}
.endedBanner {
  margin: 12px 0;
  padding: 12px 16px;

  border-radius: 12px;

  background: linear-gradient(90deg, #22c55e, #16a34a);
  color: white;

  font-weight: 900;
  text-align: center;

  animation: fadeSlide 0.4s ease;
}
.glow {
  animation: pulseGlow 0.8s ease;
}

@keyframes pulseGlow {
  0% {
    box-shadow: 0 0 0px rgba(34,197,94,0);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 0 20px rgba(34,197,94,0.8);
    transform: scale(1.05);
  }
  100% {
    box-shadow: 0 0 0px rgba(34,197,94,0);
    transform: scale(1);
  }
}

@keyframes fadeSlide {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes slideIn {
  from { transform: translateX(20px); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
  `],
  template: `
    <div class="page">
      <div class="top">
        <div class="brand">PulseLive • Presenter</div>

        <div class="meta">
          <span class="chip">Code: <b>{{ code() }}</b></span>
          <span class="chip">Participants: <b>{{ realtime.participantCount() }}</b></span>
          <span class="chip">@if (realtime.connected()) { Live } @else { Offline }</span>
          @if (secondsLeft() !== null) {
            <span class="chip">⏳ {{ secondsLeft() }}s</span>
          }
        </div>
      </div>
      @if (pollEndedMessage()) {
  <div class="endedBanner">
    ✅ Poll ended
  </div>
}

      @if (error()) {
        <p style="color:#ff5c7a; font-weight:900;">{{ error() }}</p>
      }

      @if (poll()) {
        <div #exportArea class="exportCard">
         <div class="exportHeader">
        <div class="exportTitle">{{ poll()!.question }}</div>
        <div class="exportMeta">
        <div><b>{{ formatExportDate(now()) }}</b></div>
        </div>
       </div>

          <div class="toolbar">
            <button
              type="button"
              class="btn"
              [class.active]="chartType() === 'bar'"
              (click)="chartType.set('bar')"
            >
              Bar
            </button>

            <button
              type="button"
              class="btn"
              [class.active]="chartType() === 'pie'"
              (click)="chartType.set('pie')"
            >
              Pie
            </button>
          </div>

          @if (chartType() === 'bar') {
<app-results-chart
  [rows]="resultsForDisplay()"
  [highlightedOption]="highlightedOption()"
  (hoverOption)="hoveredOption.set($event)"
  [attr.data-version]="totalVotes()"
></app-results-chart>        } @else {
            <app-results-pie [rows]="resultsForDisplay()"></app-results-pie>
          }
        </div>

        @if (hoveredOption()) {
  <div class="sidePanel">
    <h3>
      {{ hoveredOption().text }} ({{ hoveredOption().count }})
    </h3>

    @if (hoveredOption().voters?.length === 0) {
      <p>No votes yet</p>
    } @else {
      @for (v of hoveredOption().voters; track v.participantId) {
        <div class="voterItem">{{ v.name }}</div>
      }
    }
  </div>
}

        <div class="sectionCard">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <b>Live participants</b>
            <span class="muted">{{ participantsForDisplay().length }} connected</span>
          </div>

          @if (participantsForDisplay().length === 0) {
            <p class="muted" style="margin-top:10px;">No participants connected yet…</p>
          } @else {
            <div class="participantsGrid">
              @for (p of participantsForDisplay(); track p.participantId) {
                <div class="participantItem">
                  <div>{{ p.name }}</div>
                  <div class="participantMeta">Joined {{ formatTimeOnly(p.joinedAt) }}</div>
                </div>
              }
            </div>
          }
        </div>

        <div class="voteFeed">
  @for (m of voteMessages(); track m.id) {
    <div class="voteToast">{{ m.text }}</div>
  }
</div>

        @if (showComments()) {
          <div class="sectionCard">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
              <b>Live comments</b>
              <span class="muted">{{ comments().length }} total</span>
            </div>

            @if (comments().length === 0) {
              <p class="muted" style="margin-top:10px;">No comments yet…</p>
            } @else {
              <div style="margin-top:10px; display:grid; gap:10px;">
                @for (c of comments(); track c.createdAt + c.participantId) {
                  <div style="padding:10px; border-radius:12px; background: rgba(0,0,0,0.22); border:1px solid rgba(255,255,255,0.10);">
                    <div class="muted" style="font-size:12px;">
                      {{ c.participantName || displayName(c.participantId) }} • {{ formatDateTime(c.createdAt) }}
                    </div>
                    <div style="font-weight:800; margin-top:4px;">{{ c.text }}</div>
                  </div>
                }
              </div>
            }
          </div>
        }

        <div style="margin-top:16px; display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
          <button
            type="button"
            class="btn"
            (click)="toggleComments()"
            [disabled]="!pollId() || !isEnded()"
          >
            @if (showComments()) { Hide comments } @else { See comments }
          </button>

          <button
            type="button"
            class="btn"
            (click)="shareResults()"
            [disabled]="!pollId() || !pollEnded() || resultsShared()"
          >
            @if (!pollEnded()) { Share results }
            @else if (resultsShared()) { ✅ Results shared }
            @else { Share results }
          </button>

          <button
            type="button"
            class="btn"
            (click)="exportAsPng()"
            [disabled]="!isEnded() || exporting()"
          >
            @if (exporting()) { Exporting... } @else { Export PNG }
          </button>

          <button
            type="button"
            class="btn"
            (click)="exportAsPdf()"
            [disabled]="!isEnded() || exporting()"
          >
            @if (exporting()) { Exporting... } @else { Export PDF }
          </button>
            @if(pollEnded()){
             <button class="btn" (click)="savePoll()"> Save Poll
               </button>
              }
              @if(message()){
               <p class="successMsg">{{message()}}</p>
               }
               @if(pollSaved()){
                <button (click)="goToHistory()">See Poll History
               </button>
              }
          <button type="button" class="btn" (click)="exit()">Exit</button>
        </div>

      } @else {
        <p class="muted">Waiting for host to start a poll…</p>

        <div class="sectionCard">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <b>Live participants</b>
            <span class="muted">{{ participantsForDisplay().length }} connected</span>
          </div>

          @if (participantsForDisplay().length === 0) {
            <p class="muted" style="margin-top:10px;">No participants connected yet…</p>
          } @else {
            <div class="participantsGrid">
              @for (p of participantsForDisplay(); track p.participantId) {
                <div class="participantItem">
                  <div>{{ p.name }}</div>
                  <div class="participantMeta">Joined {{ formatTimeOnly(p.joinedAt) }}</div>
                </div>
              }
            </div>
          }
        </div>

<div class="sectionCard">
  <b>Votes per option</b>

  @for(opt of poll()?.options ?? []; track opt._id){

    <div class="optionRow">

      <div class="optionTop">
        <span>{{opt.text}}</span>
        <span>{{opt.votes}}</span>
      </div>

      <div class="voters">
        @for(v of opt.voters ?? []; track v.participantId){
          <span class="voter">{{v.name}}</span>
        }
      </div>

    </div>
  }

</div>
      }
      @if(showConfirm()){
  <div class="modalBackdrop">
    <div class="modal">
      <h3>{{confirmMessage()}}</h3>

      <button (click)="handleConfirm()">Yes</button>
      <button (click)="closeConfirm()">No</button>
    </div>
  </div>
}
    </div>
  `
})
export class PresenterPage implements OnInit, OnDestroy {
  @ViewChild('exportArea') exportArea?: ElementRef<HTMLElement>;

  code = signal('');
  error = signal<string | null>(null);
  participantId = signal('presenter-' + getParticipantId());
  chartType = signal<'bar' | 'pie'>('bar');
  exporting = signal(false);

  poll = computed(() => this.realtime.activePoll());

  pollId = computed(() => {
    const p: any = this.poll();
    return p ? String(p.id ?? p._id ?? '') : '';
  });

 totalVotes = computed(() => {
  const p: any = this.poll();
  if (!p) return 0;

  return (p.options ?? []).reduce(
    (sum: number, o: any) => sum + ((o.voters?.length) ?? 0),
    0
  );
});

  now = signal(Date.now());
  private tick: any = null;

  showComments = signal(false);
  comments = computed(() => this.realtime.comments());
  loadingComments = signal(false);

  resultsShared = computed(() => this.realtime.resultsShared());
  pollEnded = computed(() => (this.secondsLeft() ?? 1) <= 0);
  pollSaved = signal(false);

  showConfirm = signal(false);
  confirmType = signal<'logout' | 'exit' | null>(null);
  confirmMessage = signal('');
  voteMessages = signal<{ id: number; text: string }[]>([]);
  private voteMsgId = 0;
highlightedOption = signal<string | null>(null);
hoveredOption = signal<any | null>(null);
pollEndedMessage = signal(false);

  participantsForDisplay = computed(() => {
    return (this.realtime.participants() ?? [])
      .filter(p => !String(p.participantId).startsWith('presenter-'))
      .map(p => ({
        participantId: String(p.participantId ?? ''),
        name: String(p.name ?? '').trim() || 'Guest',
        joinedAt: String(p.joinedAt ?? '')
      }));
  });

  secondsLeft = computed(() => {
    const p: any = this.poll();
    const endsAt = p?.endsAt ? new Date(p.endsAt).getTime() : null;
    if (!endsAt) return null;
    const left = Math.ceil((endsAt - this.now()) / 1000);
    return Math.max(0, left);
  });

  isEnded = computed(() => {
    const p: any = this.poll();
    if (!p) return false;
    if (String(p.status ?? '') === 'ended') return true;
    return this.secondsLeft() === 0;
  });

resultsForDisplay = computed(() => {
  const p: any = this.poll();
  if (!p) return [];

  const total = Math.max(
    1,
    (p.options ?? []).reduce(
      (sum: number, o: any) => sum + (o.voters?.length ?? 0),
      0
    )
  );

  return (p.options ?? []).map((opt: any) => {
    const count = opt.voters?.length ?? 0;

    return {
      optionId: String(opt._id),
      text: String(opt.text ?? ''),
      count,
      percent: Math.round((count / total) * 100),
      voters: opt.voters ?? []
    };
  });
});

  nameById = computed(() => {
    const m = new Map<string, string>();
    for (const p of this.realtime.participants()) {
      m.set(p.participantId, p.name);
    }
    return m;
  });

  displayName = (participantId: string) =>
    this.nameById().get(participantId) ?? participantId;

  // -------------------------
  // FORMATTING
  // -------------------------

  formatDateTime(value: string) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;

    return d.toLocaleString([], {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatTimeOnly(value: string) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatExportDate(value: number) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString([], {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private safeFileBase() {
    const q = String((this.poll() as any)?.question ?? 'poll-results')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 50);

    return `${this.code()}-${q || 'poll-results'}`;
  }

  // -------------------------
  // EXPORT
  // -------------------------

  async exportAsPng() {
    if (!this.exportArea?.nativeElement) return;
    if (!this.isEnded()) return;

    this.exporting.set(true);
    try {
      const canvas = await html2canvas(this.exportArea.nativeElement, {
        backgroundColor: '#0b1020',
        scale: 2
      });

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.safeFileBase()}.png`;
      a.click();
    } finally {
      this.exporting.set(false);
    }
  }

  async exportAsPdf() {
    if (!this.exportArea?.nativeElement) return;
    if (!this.isEnded()) return;

    this.exporting.set(true);
    try {
      const canvas = await html2canvas(this.exportArea.nativeElement, {
        backgroundColor: '#0b1020',
        scale: 2
      });

      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
        orientation: canvas.width >= canvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${this.safeFileBase()}.pdf`);
    } finally {
      this.exporting.set(false);
    }
  }

  // -------------------------
  // SAVE POLL
  // -------------------------

  savePoll() {
    const id = this.pollId();
    if (!id) return;

    if (!this.authApi.isLoggedIn()) {
      localStorage.setItem('pendingPoll', id);

      this.router.navigate(['/auth/login'], {
        queryParams: { redirect: this.router.url }
      });

      return;
    }

    this.savePollRequest();
  }

  goToHistory() {
    this.router.navigate(['/dashboard']);
  }

  message = signal<string | null>(null);

  async savePollRequest() {
    try {
      const id = this.pollId();
      if (!id) return;

      await this.pollApi.savePoll(id);

      toast.success("Poll saved successfully!", {
        style: {
          borderRadius: "10px",
          background: "#1e293b",
          color: "#fff",
        },
      });

      this.pollSaved.set(true);
    } catch (e) {
      console.error(e);
    }
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public realtime: RealtimeService,
    private sessionApi: SessionApiService,
    private pollApi: PollApiService,
    public authApi: AuthApiService
  ) {}

  // -------------------------
  // INIT (kept improved version)
  // -------------------------

async ngOnInit() {
  const code = String(this.route.snapshot.paramMap.get('code') ?? '').toUpperCase();
  this.code.set(code);

  const previewId = String(this.route.snapshot.queryParamMap.get('pollId') ?? '').trim();

  // 1️⃣ Always fetch poll from query param if exists
  let pollData: any = null;
  if (previewId) {
    try {
      pollData = await this.pollApi.getPoll(code, previewId);
      if (pollData?._id) {
        this.realtime.activePoll.set(pollData);
        const rows = (pollData.options ?? []).map((opt: any) => ({
          optionId: String(opt._id),
          count: Number(opt.votes ?? 0),
        }));
        this.realtime.results.set(rows);
        localStorage.setItem('activePoll', JSON.stringify(pollData));
      }
    } catch (e) {
      console.error('Failed to load poll from query param', e);
    }
  }

  // 2️⃣ Otherwise restore from cache
  if (!this.realtime.activePoll()) {
    const cached = localStorage.getItem('activePoll');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed?._id && parsed?.status === 'active') {
          this.realtime.activePoll.set(parsed);
          const rows = (parsed.options ?? []).map((opt: any) => ({
            optionId: String(opt._id),
            count: Number(opt.votes ?? 0),
          }));
          this.realtime.results.set(rows);
        }
      } catch {}
    }
  }

  // 3️⃣ Fallback to getActivePoll or last poll
 if (!this.realtime.activePoll()) {
  try {
    const active = await this.pollApi.getActivePoll(code);

    if (active?.poll?._id) {
      pollData = await this.pollApi.getPoll(code, active.poll._id);
    }

    if (pollData?._id && pollData?.status === 'live') {
      this.realtime.activePoll.set(pollData);

      const rows = (pollData.options ?? []).map((opt: any) => ({
        optionId: String(opt._id),
        count: Number(opt.votes ?? 0),
      }));

      this.realtime.results.set(rows);
      localStorage.setItem('activePoll', JSON.stringify(pollData));
    }
  } catch (e: any) {
    this.error.set(e?.message ?? 'Session not found');
  }
}
this.realtime.on('vote_cast', (data: any) => {

  // 🔔 toast
  const msg = {
    id: ++this.voteMsgId,
    text: `${data.name} voted ${data.optionText}`
  };

  this.voteMessages.update(v => [...v, msg]);

  setTimeout(() => {
    this.voteMessages.update(v => v.filter(x => x.id !== msg.id));
  }, 2500);

  // ✨ highlight
  this.highlightedOption.set(data.optionId);
  setTimeout(() => this.highlightedOption.set(null), 800);

  const p: any = this.realtime.activePoll();
  if (!p) return;

  const option = p.options?.find(
    (o: any) => String(o._id) === String(data.optionId)
  );
  if (!option) return;

  if (!option.voters) option.voters = [];

  // ✅ prevent duplicates
  const exists = option.voters.some(
    (v: any) => v.participantId === data.participantId
  );

  if (!exists) {
    option.voters = [
      ...option.voters,
      {
        participantId: data.participantId,
        name: data.name
      }
    ];
  }

  // ✅ ALWAYS sync votes count
  option.votes = option.voters.length;

  // ✅ trigger change detection properly
  this.realtime.activePoll.set({
    ...p,
    options: [...p.options]
  });
});

  // 4️⃣ Join session
  try {
    await this.sessionApi.getSession(code);
    this.realtime.joinSession(code, this.participantId(), 'Presenter');
  } catch (e: any) {
    this.error.set(e?.message ?? 'Session not found');
  }

  // 5️⃣ Start clock tick
  this.tick = setInterval(() => this.now.set(Date.now()), 250);

  // 6️⃣ Handle pending poll save
  const pending = localStorage.getItem('pendingPoll');
  if (pending) {
    await this.pollApi.savePoll(pending);
    localStorage.removeItem('pendingPoll');
    toast.success('✅ Poll saved to your profile');
    this.pollSaved.set(true);
  }

 let shown = false;

effect(() => {
  if (this.isEnded() && !shown) {
    shown = true;

    this.pollEndedMessage.set(true);

    setTimeout(() => {
      this.pollEndedMessage.set(false);
    }, 3000);
  }
});
}

  // -------------------------
  // COMMENTS / SHARE / EXIT
  // -------------------------

  async toggleComments() {
    this.showComments.set(!this.showComments());

    if (!this.showComments()) return;

    if (this.realtime.comments().length === 0 && this.pollId()) {
      this.loadingComments.set(true);
      try {
        const data = await this.pollApi.getComments(this.code(), this.pollId());
        this.realtime.comments.set(data?.comments ?? []);
      } finally {
        this.loadingComments.set(false);
      }
    }
  }

  async shareResults() {
    const pid = this.pollId();
    if (!pid) return;
    if (!this.isEnded()) return;
    if (this.resultsShared()) return;

    try {
      await this.pollApi.shareResults(this.code(), pid);
      this.realtime.resultsShared.set(true);
    } catch {}
  }

  confirmExit() {
    this.confirmType.set('exit');
    this.confirmMessage.set('Are you sure you want to exit?');
    this.showConfirm.set(true);
  }

  closeConfirm() {
    this.showConfirm.set(false);
  }

  handleConfirm() {
    const type = this.confirmType();
    if (type === 'exit') {
      this.router.navigate(['/']);
    }

    this.showConfirm.set(false);
  }

  ngOnDestroy() {
    if (this.tick) clearInterval(this.tick);
    this.realtime.leaveSession();
  }

  exit() {
    this.confirmExit();
  }
}