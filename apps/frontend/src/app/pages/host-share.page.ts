import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellComponent } from '../shared/shell.component';
import { QrComponent } from '../shared/qr.component';
import { PollApiService } from '../core/poll-api.service';
import { getBestBaseUrl } from '../core/network';
import { RealtimeService } from '../core/realtime.service';

@Component({
  standalone: true,
  selector: 'app-host-share',
  imports: [CommonModule, ShellComponent, QrComponent],
  styles: [`
    .card {
      border-radius: 22px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
      backdrop-filter: blur(12px);
      box-shadow: 0 18px 60px rgba(0,0,0,0.35);
      padding: 18px;
    }

    .grid {
      display:flex;
      gap: 18px;
      flex-wrap: wrap;
      align-items:flex-start;
    }

    .muted { opacity: 0.75; font-weight: 800; }

    label {
      font-weight: 900;
      opacity: 0.85;
      display: block;
      margin: 0 0 8px;
    }

    input {
      width: 100%;
      padding: 12px 12px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.18);
      color: rgba(232,236,255,0.95);
      font-weight: 800;
      outline: none;
    }

    input:focus {
      border-color: rgba(124,92,255,0.70);
      box-shadow: 0 0 0 3px rgba(124,92,255,0.18);
    }

    .warn {
      margin-top: 10px;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(255,92,122,0.35);
      background: rgba(255,92,122,0.08);
      font-weight: 900;
      color: rgba(255,200,210,0.95);
    }

    .btnRow {
      display:flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 14px;
      align-items:center;
    }

    button {
      border: 1px solid rgba(124,92,255,0.70);
      background: rgba(124,92,255,0.22);
      color: rgba(232,236,255,0.95);
      padding: 10px 14px;
      border-radius: 14px;
      font-weight: 1000;
      cursor: pointer;
      transition: transform .12s ease, background .12s ease, border-color .12s ease, opacity .12s ease;
    }
    button:hover {
      transform: translateY(-1px);
      background: rgba(124,92,255,0.28);
      border-color: rgba(124,92,255,0.82);
    }
    button:disabled { opacity: 0.55; cursor: not-allowed; transform:none; }

    .btnGhost {
      border-color: rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.06);
    }

    .errorBox {
      margin-top: 12px;
      padding: 12px;
      border-radius: 16px;
      border: 1px solid rgba(255,92,122,0.35);
      background: rgba(255,92,122,0.08);
      font-weight: 800;
    }
  `],
  template: `
    <app-shell title="Share & Start" subtitle="Share the room QR, set a timer, then start the poll.">

      <div class="card">
        <p class="muted" style="margin-top:0;">Session code: <b>{{ code() }}</b></p>

        <!-- Base URL (important for phones) -->
        <div style="margin-top:10px; max-width:520px;">
          <label>QR Base URL (must be reachable from phones)</label>
          <input
            [value]="baseUrl()"
            (input)="baseUrl.set(($any($event.target).value || '').toString().trim())"
            placeholder="http://192.168.100.214:4200"
          />
          @if (baseUrl().includes('localhost') || baseUrl().includes('127.0.0.1')) {
            <div class="warn">
              You are on <b>localhost</b>. Phones cannot open localhost.
              Use your <b>Network URL</b> (example: http://192.168.100.214:4200).
            </div>
          }
        </div>

        <div class="grid" style="margin-top:14px;">
          <div>
            <p class="muted" style="margin:0 0 6px;">Scan to join</p>
            <app-qr [value]="joinUrl()"></app-qr>
          </div>

          <div style="min-width:280px; flex: 1;">
            <p class="muted" style="margin:0 0 6px;">Join link</p>
            <input [value]="joinUrl()" readonly />
            <p class="muted" style="margin-top:10px;">Participants join at <b>{{ code() }}</b></p>

            <div style="margin-top:14px; max-width:320px;">
              <label>Timer (seconds)</label>
              <input
                type="number"
                min="10"
                max="600"
                [value]="durationSec()"
                (input)="durationSec.set(+$any($event.target).value || 60)"
              />
              <p class="muted" style="margin-top:8px;">Recommended: 60–120s</p>
            </div>
          </div>
        </div>

        @if (error()) {
          <div class="errorBox">{{ error() }}</div>
        }

        <div class="btnRow">
          <button type="button" (click)="startPoll()" [disabled]="starting() || !pollId()">
            Start Poll
          </button>

          <button type="button" class="btnGhost" (click)="router.navigate(['/host', code(), 'poll'])">
            Create another poll
          </button>

          <button type="button" class="btnGhost" (click)="exit()">
            Exit
          </button>
        </div>
      </div>

    </app-shell>
  `
})
export class HostSharePage{
  code = signal('');
  pollId = signal<string | null>(null);
  starting = signal(false);
  error = signal<string | null>(null);

  durationSec = signal(60);

  // ✅ Default to a best guess, but allow manual override
  baseUrl = signal(getBestBaseUrl());

  joinUrl = computed(() => {
    const base = (this.baseUrl() || '').replace(/\/+$/, ''); // trim trailing slash
    return `${base}/s/${this.code()}`;
  });

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private api: PollApiService,
      public realtime: RealtimeService
  ) 
  
  {
    const code = String(this.route.snapshot.paramMap.get('code') ?? '').toUpperCase();
    this.code.set(code);

   const raw = this.route.snapshot.queryParamMap.get('pollId');

if (!raw || raw === 'undefined' || raw === 'null') {
  console.error('Invalid pollId from URL:', raw);
  this.pollId.set(null); // works only if signal allows null
} else {
  this.pollId.set(raw);
}
  }

  exit() {
    this.router.navigate(['/']);
  }

  async startPoll() {
  const pollId = this.pollId(); // store once

  if (!pollId) {
    this.error.set('Missing pollId. Create a poll first.');
    return;
  }

  this.starting.set(true);
  this.error.set(null);

  try {
    const started = await this.api.startPoll(this.code(), pollId, this.durationSec());

// ✅ FORCE correct poll immediately
if (started?.poll) {
  this.realtime.activePoll.set(started.poll);

  const rows = (started.poll.options ?? []).map((opt: any) => ({
    optionId: String(opt._id),
    count: Number(opt.votes ?? 0),
  }));

  this.realtime.results.set(rows);

  if (started?.poll?.status === 'active') {
  localStorage.setItem('activePoll', JSON.stringify(started.poll));
}
}

    this.router.navigate(['/presenter', this.code()]);
  } catch (e: any) {
    this.error.set(e?.message ?? 'Failed to start poll');
  } finally {
    this.starting.set(false);
  }
}
}