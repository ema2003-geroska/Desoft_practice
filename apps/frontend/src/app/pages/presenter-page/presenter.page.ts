import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal, ElementRef, ViewChild, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getParticipantId } from '../../core/participant-id';
import { PollApiService } from '../../core/poll-api.service';
import { RealtimeService } from '../../core/realtime.service';
import { SessionApiService } from '../../core/session-api.service';
import { ResultsChartComponent } from '../../shared/results-chart.component';
import { ResultsPieComponent } from '../../shared/results-pie.component';
import { AuthApiService } from '../../core/auth-api.service';
import toast from "react-hot-toast";

type ResultRow = { optionId: string; text: string; count: number; percent: number };

@Component({
  standalone: true,
  selector: 'app-presenter',
  imports: [CommonModule, ResultsChartComponent, ResultsPieComponent],
   templateUrl: './presenter.page.html',
  styleUrls: ['./presenter.page.css']
})
export class PresenterPage implements OnInit, OnDestroy {
  @ViewChild('exportArea') exportArea?: ElementRef<HTMLElement>;

  code = signal('');
  error = signal<string | null>(null);
  participantId = signal('presenter-' + getParticipantId());
  chartType = signal<'bar' | 'pie'>('bar');
  exporting = signal(false);
  private highlightQueue: string[] = [];
  private isHighlighting = false;
  showComments = signal(false);
  comments = computed(() => this.realtime.comments());
  loadingComments = signal(false);
  resultsShared = computed(() => this.realtime.resultsShared());
  pollEnded = computed(() => (this.secondsLeft() ?? 1) <= 0);
  pollSaved = signal(false);
  showConfirm = signal(false);
  confirmType = signal<'logout' | 'exit' | null>(null);
  confirmMessage = signal('');
  highlightedOption = signal<string | null>(null);
  hoveredOptionId = signal<string | null>(null);
  pollEndedMessage = signal(false);
  nowMs = signal(Date.now());
  nowTick = signal(0);
  private clockInterval: any;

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
  this.nowTick(); // 👈 IMPORTANT reactive trigger

  const p: any = this.poll();
  const endsAt = p?.endsAt ? new Date(p.endsAt).getTime() : null;
  if (!endsAt) return null;

  const left = Math.ceil(
    (endsAt - this.realtime.getServerNow()) / 1000
  );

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

  hoveredOption = computed(() => {
  const id = this.hoveredOptionId();
  if (!id) return null;

  return this.resultsForDisplay().find(
    (r: {
      optionId: string;
      text: string;
      count: number;
      percent: number;
      voters: any[];
    }) => r.optionId === id
  ) ?? null;
});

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
  // ✅ store where user came from
  localStorage.setItem('returnToPresenter', this.router.url);

  this.router.navigate(['/dashboard']);
}

  message = signal<string | null>(null);

  async savePollRequest() {
  try {
    const id = this.pollId();
    if (!id) return;

    await this.pollApi.savePoll(id);

    // ✅ TOAST
    toast.success("Poll saved successfully!");

    // ✅ FALLBACK UI MESSAGE
    this.message.set("✅ Poll saved successfully!");

    this.pollSaved.set(true);

    // optional: auto-hide message
    setTimeout(() => this.message.set(null), 3000);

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
  ) {
     effect(() => {
  const pollId = this.pollId();
  if (!pollId) return;

  const key = `pollEndedShown_${pollId}`;

  if (this.isEnded() && !localStorage.getItem(key)) {
    localStorage.setItem(key, 'true');

    this.pollEndedMessage.set(true);

    setTimeout(() => {
      this.pollEndedMessage.set(false);
    }, 3000);
  }
});
  }

async ngOnInit() {

  this.realtime.on('vote_cast', (data: any) => {
    this.highlightQueue.push(data.optionId);
    this.processHighlightQueue();
  });

this.realtime.on('poll_updated', (data: any) => {
  this.realtime.activePoll.set(data.poll);
});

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
  this.clockInterval = setInterval(() => {
  this.nowTick.update(v => v + 1);
}, 250);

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

  // 4️⃣ Join session
  try {
    await this.sessionApi.getSession(code);
    this.realtime.joinSession(code, this.participantId(), 'Presenter');
  } catch (e: any) {
    this.error.set(e?.message ?? 'Session not found');
  }
  // 6️⃣ Handle pending poll save
  const pending = localStorage.getItem('pendingPoll');
  if (pending) {
    await this.pollApi.savePoll(pending);
    localStorage.removeItem('pendingPoll');
    toast.success('✅ Poll saved to your profile');
    this.pollSaved.set(true);
  }
}
  // -------------------------
  // COMMENTS / SHARE / EXIT
  // -------------------------
private processHighlightQueue() {
  if (this.isHighlighting || this.highlightQueue.length === 0) return;

  this.isHighlighting = true;

  const optionId = this.highlightQueue.shift()!;

  this.highlightedOption.set(optionId);

  setTimeout(() => {
    this.highlightedOption.set(null);

    this.isHighlighting = false;

    this.processHighlightQueue();
  }, 1200);
}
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
  if (this.clockInterval) clearInterval(this.clockInterval);
  this.realtime.leaveSession();
}

  exit() {
    this.confirmExit();
  }
}