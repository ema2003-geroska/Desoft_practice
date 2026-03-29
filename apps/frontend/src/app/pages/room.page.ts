import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, effect, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { getParticipantId } from '../core/participant-id';
import { PollApiService } from '../core/poll-api.service';
import { RealtimeService } from '../core/realtime.service';
import { SessionApiService } from '../core/session-api.service';
import { ShellComponent } from '../shared/shell.component';
import { firstValueFrom } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-room',
  imports: [CommonModule, ShellComponent],
  styles: [`
    .row { display:flex; gap:12px; align-items:center; flex-wrap:wrap; }
    .chip {
      display:inline-flex; align-items:center; gap:8px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.18);
      padding: 8px 10px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 13px;
      backdrop-filter: blur(10px);
    }
    .dot { width:10px; height:10px; border-radius:999px; background: #22c55e; }
    .dot.off { background:#ff5c7a; }

    .pollCard { margin-top: 12px; }
    .question { font-size: 18px; font-weight: 900; margin: 0 0 12px; }

    .options { display:grid; gap:10px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }

    .opt {
      text-align:left;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.06);
      border-radius: 18px;
      padding: 14px 14px;
      cursor: pointer;
      transition: transform .06s ease, background .08s ease, border-color .08s ease, box-shadow .08s ease;
      font-weight: 900;
      position: relative;
      overflow: hidden;
      min-height: 64px;
      display:flex;
      flex-direction: column;
      gap: 8px;
    }
    .opt:hover { transform: translateY(-1px); background: rgba(255,255,255,0.09); }
    .opt:disabled { opacity: 0.78; cursor: not-allowed; transform:none; }

    .optHead { display:flex; align-items:center; gap:10px; }
    .swatch { width:12px; height:12px; border-radius:4px; flex: 0 0 auto; }
    .optText { font-size: 15px; letter-spacing: 0.1px; }

    .accent {
      position:absolute;
      left:0; top:0; bottom:0;
      width: 6px;
      opacity: 0.95;
    }

    .sub { font-size: 12px; opacity: 0.75; font-weight: 700; }

    .confirm {
      margin-top: 14px;
      border: 1px solid rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.06);
      border-radius: 16px;
      padding: 12px;
    }

    .options.locked {
      filter: blur(1px);
      opacity: 0.72;
    }
    .options.locked .opt { pointer-events: none; }
    .options.locked .opt.selected {
      filter: none;
      opacity: 1;
      outline: 2px solid rgba(255,255,255,0.18);
    }

    .freezeAll {
      filter: blur(2px);
      opacity: 0.72;
      pointer-events: none;
    }

    .toast {
      position: fixed;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 12px;
      border-radius: 999px;
      background: rgba(0,0,0,0.6);
      border: 1px solid rgba(255,255,255,0.16);
      font-weight: 900;
      z-index: 9999;
      backdrop-filter: blur(10px);
    }

    textarea {
      border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.18);
      color: rgba(232,236,255,0.92);
      padding: 10px 12px;
      outline: none;
      resize: vertical;
    }

    .modalBack {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.55);
      backdrop-filter: blur(10px);
      z-index: 10000;
      display: grid;
      place-items: center;
      padding: 16px;
    }
    .modal {
      width: min(560px, 100%);
      border-radius: 18px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(18,22,40,0.88);
      box-shadow: 0 30px 90px rgba(0,0,0,0.55);
      padding: 16px;
    }
    .modal h3 { margin: 0; font-weight: 1000; }
    .modal p  { margin: 8px 0 0; opacity: 0.85; font-weight: 700; line-height: 1.5; }
  `],
  template: `
    <app-shell title="Room" subtitle="Vote live. Results are displayed on the presenter screen.">

      <div class="row">
        @if (namePromptOpen()) {
          <span class="chip">Enter name to connect</span>
        } @else {
          <span class="chip">
            <span class="dot" [class.off]="!realtime.connected()"></span>
            @if (realtime.connected()) { Live } @else { Offline }
          </span>
        }

        <span class="chip">Code: <b>{{ code() }}</b></span>
        <span class="chip">Participants: <b>{{ realtime.participantCount() }}</b></span>

        @if (title()) {
          <span class="chip">Session: <b>{{ title() }}</b></span>
        }

        @if (poll() && secondsLeft() !== null) {
          <span class="chip">⏳ {{ secondsLeft() }}s</span>
        }
      </div>

      @if (error()) {
        <p class="error" style="margin-top:10px;">{{ error() }}</p>
      }

      <hr />

      @if (poll()) {
        <div class="card pollCard">
          <p class="question">{{ poll()!.question }}</p>

          @if (pollEnded() && !hasVotedThisPoll()) {
            <div class="card" style="margin-bottom:12px;">
              <p style="margin:0; font-weight:1000;">⏰ Time ended</p>
              <p class="muted" style="margin:6px 0 0;">Voting is closed for this poll.</p>
            </div>
          }

          <div [class.freezeAll]="freezeAll()">

            <div class="options" [class.locked]="isVotedLock()">
              @for (opt of poll()!.options; track opt._id) {
                <button
                  type="button"
                  class="opt"
                  [class.selected]="selectedOptionId() === toStr(opt._id)"
                  (click)="selectOption(toStr(opt._id))"
                  [disabled]="loadingVote() || isVotingClosed()"
                  [style.borderColor]="selectedOptionId() === toStr(opt._id) ? optionColor(opt._id) : 'rgba(255,255,255,0.14)'"
                  [style.boxShadow]="selectedOptionId() === toStr(opt._id) ? ('0 0 0 2px ' + optionColor(opt._id) + '33') : 'none'"
                >
                  <span class="accent" [style.background]="optionColor(opt._id)"></span>

                  <div class="optHead">
                    <span class="swatch" [style.background]="optionColor(opt._id)"></span>
                    <span class="optText">{{ opt.text }}</span>
                  </div>

                  @if (!isVotingClosed() && selectedOptionId() === toStr(opt._id)) {
                    <div class="sub">Selected</div>
                  } @else if (hasVotedThisPoll() && selectedOptionId() === toStr(opt._id)) {
                    <div class="sub">✅ Your vote</div>
                  } @else if (pollEnded() && !hasVotedThisPoll()) {
                    <div class="sub">Time ended</div>
                  } @else if (hasVotedThisPoll()) {
                    <div class="sub">Voting closed</div>
                  } @else if (loadingVote()) {
                    <div class="sub">Submitting…</div>
                  } @else {
                    <div class="sub">Tap to select</div>
                  }
                </button>
              }
            </div>

            @if (votingError()) {
              <p class="error" style="margin-top:10px;">{{ votingError() }}</p>
            }

            @if (!isVotingClosed()) {
              <div style="margin-top:14px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <button
                  type="button"
                  (click)="openConfirm()"
                  [disabled]="!selectedOptionId() || loadingVote() || isVotingClosed()"
                >
                  Submit vote
                </button>

                @if (!selectedOptionId()) {
                  <span class="muted">Select an option first.</span>
                }
              </div>
            }

            @if (confirmOpen()) {
              <div class="confirm">
                <p style="margin:0; font-weight:1000;">Are you sure?</p>
                <p class="muted" style="margin:6px 0 0;">
                  You selected: <b>{{ selectedOptionText() }}</b>
                </p>

                <div style="margin-top:12px; display:flex; gap:10px; flex-wrap:wrap;">
                  <button type="button" (click)="confirmSubmit()" [disabled]="loadingVote() || isVotingClosed()">
                    Yes, submit it.
                  </button>

                  <button type="button" (click)="confirmOpen.set(false)" [disabled]="loadingVote()">
                    No, choose other.
                  </button>
                </div>
              </div>
            }
          </div>

          @if (hasVotedThisPoll() || justVoted()) {
  <div class="card" style="margin-top:14px;">
    <p style="margin:0; font-weight:1000;">✅ Vote submitted</p>
    <p class="muted" style="margin:6px 0 0;">You can’t vote again for this poll.</p>

    @if (!pollEnded()) {
      <p class="muted" style="margin:8px 0 0;">
        Please wait for the poll to end. After that, you can leave a comment and,
        if the presenter shares them, view the results.
      </p>
    }
  </div>
}

          @if (showResults()) {
            <div class="card" style="margin-top:14px;">
              <p style="margin:0; font-weight:1000;">📊 Results</p>
              <p class="muted" style="margin:6px 0 0;">Total votes: <b>{{ totalVotes() }}</b></p>
              @if (resultsSharedAt()) {
                <p class="muted" style="margin:6px 0 0;">Shared: <b>{{ formatDateTime(resultsSharedAt()) }}</b></p>
              }

              <div style="margin-top:12px; display:grid; gap:10px;">
                @for (r of resultsForUser(); track r.id) {
                  <div style="padding:10px; border-radius:14px; border:1px solid rgba(255,255,255,0.12); background: rgba(0,0,0,0.18);">
                    <div style="display:flex; justify-content:space-between; gap:10px; font-weight:900;">
                      <span>
                        <span style="display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:8px;"
                              [style.background]="r.color"></span>
                        {{ r.text }}
                      </span>
                      <span>{{ r.count }} ({{ r.percent }}%)</span>
                    </div>
                    <div style="margin-top:8px; height:10px; border-radius:999px; background: rgba(255,255,255,0.08); overflow:hidden;">
                      <div style="height:100%; border-radius:999px;"
                           [style.width.%]="r.percent"
                           [style.background]="r.color"></div>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @if (pollEnded()) {
            <div class="card" style="margin-top:14px;">
              <p style="margin:0; font-weight:1000;">💬 Leave a comment</p>

              @if (!commentDone()) {
                <textarea
                  rows="3"
                  style="width:100%; margin-top:10px;"
                  [value]="commentText()"
                  (input)="commentText.set(($any($event.target).value || '').toString())"
                  placeholder="Write your comment..."
                ></textarea>

                <div style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;">
                  <button
                    type="button"
                    (click)="submitComment()"
                    [disabled]="commentSaving() || !commentText().trim()"
                  >
                    @if (commentSaving()) { Sending... } @else { Send comment }
                  </button>
                </div>
              } @else {
                <p class="muted" style="margin-top:8px;">✅ Thanks! Your comment was sent to the presenter.</p>

                <div style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;">
                  <button type="button" (click)="showOwnComment.set(!showOwnComment())">
                    @if (showOwnComment()) { Hide comment } @else { See comment }
                  </button>
                </div>

                @if (showOwnComment()) {
                  <div style="margin-top:12px; padding:12px; border-radius:14px; border:1px solid rgba(255,255,255,0.12); background: rgba(0,0,0,0.18);">
                    <div class="muted" style="font-size:12px;">
                      {{ name() || 'You' }} • {{ formatDateTime(submittedCommentAt()) }}
                    </div>
                    <div style="font-weight:800; margin-top:6px;">
                      {{ submittedCommentText() }}
                    </div>
                  </div>
                }
              }
              
            </div>

            <div style="margin-top:14px; display:flex; justify-content:flex-end;">
  <button
    type="button"
    (click)="confirmExit()"
    [disabled]="!hasVotedThisPoll() && !justVoted()"
  >
    Exit
  </button>
</div>
          }
        </div>

      } @else {
        <div class="card">
          <p class="muted" style="margin:0 0 12px;">Waiting for host to start a poll…</p>

          <div class="skeleton" style="height:24px; width: 70%;"></div>
          <div style="height:10px;"></div>

          <div style="display:grid; gap:10px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));">
            <div class="skeleton" style="height:58px;"></div>
            <div class="skeleton" style="height:58px;"></div>
            <div class="skeleton" style="height:58px;"></div>
            <div class="skeleton" style="height:58px;"></div>
          </div>

          <div style="height:14px;"></div>
          <div class="skeleton" style="height:12px; width: 40%;"></div>
          <div style="height:8px;"></div>
          <div class="skeleton" style="height:10px; width: 100%; border-radius: 999px;"></div>
        </div>
      }

      @if (showResultsPrompt()) {
        <div class="modalBack">
          <div class="modal">
            <h3>📊 Results are available</h3>
            <p>The presenter shared the results. Do you want to view them?</p>

            <div style="margin-top:14px; display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" (click)="declineResults()">Not now.</button>
              <button type="button" (click)="acceptResults()">Yes, show results.</button>
            </div>
          </div>
        </div>
      }

      @if (showToast()) {
        <div class="toast">{{ toastText() }}</div>
      }

      @if (namePromptOpen()) {
        <div class="modalBack">
          <div class="modal">
            <h3>👋 What’s your name?</h3>
            <p>Please enter your name before joining the poll.</p>

            <div style="margin-top:12px;">
              <input
                style="width:100%; padding:12px; border-radius:14px; border:1px solid rgba(255,255,255,0.14);
                       background: rgba(0,0,0,0.18); color: rgba(232,236,255,0.95); font-weight:800; outline:none;"
                [value]="name()"
                (input)="name.set(($any($event.target).value || '').toString())"
                placeholder="e.g. Ema"
                maxlength="32"
              />
              @if (nameError()) {
                <div style="margin-top:10px; padding:10px; border-radius:14px; border:1px solid rgba(255,92,122,0.35);
                            background: rgba(255,92,122,0.08); font-weight:800;">
                  {{ nameError() }}
                </div>
              }
            </div>

            <div style="margin-top:14px; display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" (click)="exitToLanding()">Cancel</button>
              <button type="button" (click)="saveNameAndJoin()" [disabled]="!name().trim()">Continue</button>
            </div>
          </div>
        </div>
      }
      <div class="modalBack" *ngIf="showConfirm() && confirmType() === 'exit'">
  <div class="modal">
    <h3>⚠️ Confirmation</h3>
    <p>{{ confirmMessage() }}</p>

    <div style="margin-top:14px; display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
    <button type="button" (click)="handleConfirm()">Yes.</button>
    <button type="button" (click)="closeConfirm()">No.</button>
    </div>
  </div>
</div>
    </app-shell>
  `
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
    const left = Math.ceil((endsAt - Date.now()) / 1000);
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