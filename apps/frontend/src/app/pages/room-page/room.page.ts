import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, effect, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { getParticipantId } from '../../core/participant-id';
import { PollApiService } from '../../core/poll-api.service';
import { RealtimeService } from '../../core/realtime.service';
import { SessionApiService } from '../../core/session-api.service';
import { ShellComponent } from '../../shared/shell.component';

@Component({
  standalone: true,
  selector: 'app-room',
  imports: [CommonModule, ShellComponent],
  templateUrl: './room.page.html',
  styleUrls: ['./room.page.css']
})
export class RoomPage implements OnInit, OnDestroy {
  code = signal('');
  title = signal('');
  error = signal<string | null>(null);

  participantId = signal(getParticipantId());

  loadingVote = signal(false);
  votingError = signal<string | null>(null);

  justVoted = signal(false);

  poll = computed(() => this.realtime.activePoll());
  pollId = computed(() => {
    const p: any = this.poll();
    return p ? String(p.id ?? p._id) : '';
  });

  selectedOptionId = signal<string>('');
  confirmOpen = signal(false);

  showToast = signal(false);
  toastText = signal('✅ Connected');

  now = signal(Date.now());
  private tick: any = null;

  // comments
  commentText = signal('');
  commentSaving = signal(false);
  commentDone = signal(false);
  submittedCommentText = signal('');
  submittedCommentAt = signal('');
  showOwnComment = signal(false);

  // results sharing UX
  showResultsPrompt = signal(false);
  showResults = signal(false);
  resultsSharedAt = signal('');
  private promptedForPollId = signal<string>('');

  // user's name
  name = signal('');
  namePromptOpen = signal(false);
  nameError = signal<string | null>(null);
  private nameKey = computed(() => `pulselive:name:${this.code()}`);

  //confirm exit
  showConfirm = signal(false);
confirmType = signal<'logout' | 'exit' | null>(null);

confirmMessage = signal('');

  toStr(v: any): string {
    return String(v ?? '');
  }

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

  private voteKey = computed(() => `pulselive:voted:${this.pollId()}:${this.participantId()}`);
  private selectedKey = computed(() => `pulselive:selected:${this.pollId()}:${this.participantId()}`);

  hasVotedThisPoll = computed(() => {
    const pid = this.pollId();
    if (!pid) return false;
    return localStorage.getItem(this.voteKey()) === '1';
  });

  secondsLeft = computed(() => {
    this.now();
    const p: any = this.poll();
    const endsAt = p?.endsAt ? new Date(p.endsAt).getTime() : null;
    if (!endsAt) return null;
   const left = Math.ceil(
  (endsAt - this.realtime.getServerNow()) / 1000);
    return Math.max(0, left);
  });

  pollEnded = computed(() => {
    const p: any = this.poll();
    if (!p) return false;

    if (String(p.status ?? '') === 'ended') return true;

    const left = this.secondsLeft();
    return left !== null && left <= 0;
  });

  freezeAll = computed(() => this.pollEnded() && this.confirmOpen() && !this.hasVotedThisPoll());

  isVotedLock = computed(() => this.justVoted() || this.hasVotedThisPoll());
  isVotingClosed = computed(() => this.justVoted() || this.hasVotedThisPoll() || this.pollEnded());

  selectedOptionText = computed(() => {
    const p: any = this.poll();
    const id = this.selectedOptionId();
    if (!p || !id) return '';
    const opt = (p.options ?? []).find((o: any) => String(o._id) === id);
    return opt ? String(opt.text ?? '') : '';
  });

  totalVotes = computed(() => this.realtime.results().reduce((s: number, r: any) => s + (r.count ?? 0), 0));

  resultsForUser = computed(() => {
    const p: any = this.poll();
    if (!p) return [];

    const map = new Map<string, number>();
    for (const r of this.realtime.results()) map.set(String(r.optionId), Number(r.count ?? 0));

    const total = Math.max(1, this.totalVotes());

    return (p.options ?? []).map((opt: any) => {
      const id = String(opt._id);
      const count = map.get(id) ?? 0;
      const percent = Math.round((count / total) * 100);
      return { id, text: String(opt.text ?? ''), count, percent, color: this.optionColor(id) };
    });
  });

  private palette = [
    '#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7',
    '#06b6d4', '#f97316', '#14b8a6', '#e11d48', '#84cc16'
  ];

  optionColor(optionId: any): string {
    const p: any = this.poll();
    const opts: any[] = p?.options ?? [];
    const id = this.toStr(optionId);
    const idx = Math.max(0, opts.findIndex(o => this.toStr(o?._id) === id));
    return this.palette[idx % this.palette.length];
  }

  constructor(
    private route: ActivatedRoute,
    public realtime: RealtimeService,
    private api: SessionApiService,
    private pollApi: PollApiService,
    private router: Router
  ) {
    effect(() => {
      const pid = this.pollId();

      this.justVoted.set(false);
      this.confirmOpen.set(false);
      this.votingError.set(null);

      this.commentText.set('');
      this.commentSaving.set(false);
      this.commentDone.set(false);
      this.submittedCommentText.set('');
      this.submittedCommentAt.set('');
      this.showOwnComment.set(false);

      this.showResultsPrompt.set(false);
      this.showResults.set(false);
      this.resultsSharedAt.set('');
      this.promptedForPollId.set('');

      if (!pid) {
        this.selectedOptionId.set('');
        return;
      }

      const saved = localStorage.getItem(this.selectedKey()) ?? '';
      this.selectedOptionId.set(saved);
    });

    effect(() => {
      if (this.realtime.connected()) {
        this.toastText.set('✅ You’re connected');
        this.showToast.set(true);
        setTimeout(() => this.showToast.set(false), 1600);
      }
    });

    effect(() => {
      const pid = this.pollId();
      const shared = this.realtime.resultsShared();
      if (!pid || !shared) return;
      if (!this.pollEnded()) return;

      if (!this.resultsSharedAt()) {
        this.resultsSharedAt.set(new Date().toISOString());
      }

      if (this.promptedForPollId() === pid) return;
      if (this.showResults()) return;

      this.promptedForPollId.set(pid);
      this.showResultsPrompt.set(true);
    });

    effect(() => {
      if (this.pollEnded() && this.confirmOpen()) {
        this.confirmOpen.set(false);
      }
    });
  }

  acceptResults() {
    this.showResults.set(true);
    this.showResultsPrompt.set(false);
  }

  declineResults() {
    this.showResultsPrompt.set(false);
  }

  exitToLanding() {
    this.router.navigate(['/']);
  }

  saveNameAndJoin() {
    this.nameError.set(null);

    const n = (this.name() ?? '').trim();
    if (!n) {
      this.nameError.set('Please enter your name.');
      return;
    }

    const safe = n.slice(0, 32);
    localStorage.setItem(this.nameKey(), safe);
    this.name.set(safe);
    this.namePromptOpen.set(false);

    this.realtime.joinSession(this.code(), this.participantId(), safe);
  }

  async ngOnInit() {
    const code = String(this.route.snapshot.paramMap.get('code') ?? '').toUpperCase();
    this.code.set(code);

    try {
      const session = await this.api.getSession(code);
      this.title.set(session.title);

      this.realtime.activePoll.set(null);
      this.realtime.results.set([]);

      const storedName = (localStorage.getItem(this.nameKey()) ?? '').trim();
      this.name.set(storedName);

      if (!storedName) {
        this.namePromptOpen.set(true);
      } else {
        this.realtime.joinSession(code, this.participantId(), storedName);
      }

      let pollData: any = null;

const active = await this.pollApi.getActivePoll(code);

if (active?.poll && (active.poll.status === 'live' || active.poll.status === 'ended')) {
  this.realtime.activePoll.set(active.poll);

  const rows = (active.poll.options ?? []).map((opt: any) => ({
    optionId: String(opt._id),
    count: Number(opt.votes ?? 0)
  }));

  this.realtime.results.set(rows);
} else {
  // ✅ no poll yet → waiting screen
  this.realtime.activePoll.set(null);
  this.realtime.results.set([]);
}

      this.tick = setInterval(() => this.now.set(Date.now()), 250);
    } catch (e: any) {
      this.error.set(e?.message ?? 'Session not found');
    }
  }

  selectOption(optionId: string) {
    if (this.isVotingClosed()) return;
    this.selectedOptionId.set(optionId);
    localStorage.setItem(this.selectedKey(), optionId);
    this.votingError.set(null);
  }

  openConfirm() {
    if (!this.selectedOptionId() || this.isVotingClosed()) return;
    this.confirmOpen.set(true);
  }

  async confirmSubmit() {
    const pollId = this.pollId();
    const optionId = this.selectedOptionId();

    if (!pollId || !optionId) return;
    if (this.isVotingClosed()) return;

    this.loadingVote.set(true);
    this.votingError.set(null);

    this.justVoted.set(true);

    try {
  const name = this.name() || localStorage.getItem(this.nameKey()) || 'Guest';
  await this.pollApi.vote(
  pollId,
  optionId,
  this.participantId(),
  name,
  this.code() 
);    
  localStorage.setItem(this.voteKey(), '1');
      this.confirmOpen.set(false);

      this.toastText.set('✅ Vote submitted');
      this.showToast.set(true);
      setTimeout(() => this.showToast.set(false), 1600);
    } catch (e: any) {
      this.justVoted.set(false);
      this.votingError.set(e?.message ?? 'Voting failed');
    } finally {
      this.loadingVote.set(false);
    }
  }

  async submitComment() {
    const pid = this.pollId();
    const text = this.commentText().trim();
    if (!pid || !text) return;

    this.commentSaving.set(true);
    this.votingError.set(null);

    try {
      const participantName = localStorage.getItem(this.nameKey()) ?? this.name() ?? '';
      await this.pollApi.submitComment(pid, this.participantId(), text, participantName);

      this.submittedCommentText.set(text);
      this.submittedCommentAt.set(new Date().toISOString());
      this.showOwnComment.set(false);

      this.commentDone.set(true);
      this.toastText.set('✅ Comment sent');
      this.showToast.set(true);
      setTimeout(() => this.showToast.set(false), 1600);
    } catch (e: any) {
      this.votingError.set(e?.message ?? 'Failed to send comment');
    } finally {
      this.commentSaving.set(false);
    }
  }
  confirmExit(){
 this.confirmType.set('exit');
 this.confirmMessage.set('Are you sure you want to exit?');
 this.showConfirm.set(true);
}
closeConfirm(){
  this.showConfirm.set(false);
}

handleConfirm(){

  const type = this.confirmType();


  if(type === 'exit'){
    this.router.navigate(['/']);
  }

  this.showConfirm.set(false);
}

  ngOnDestroy() {
    if (this.tick) clearInterval(this.tick);
    this.realtime.leaveSession();
  }
}