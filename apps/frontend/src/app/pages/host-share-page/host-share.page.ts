import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ShellComponent } from '../../shared/shell.component';
import { QrComponent } from '../../shared/qr.component';
import { PollApiService } from '../../core/poll-api.service';
import { getBestBaseUrl } from '../../core/network';
import { RealtimeService } from '../../core/realtime.service';

@Component({
  standalone: true,
  selector: 'app-host-share',
  imports: [CommonModule, ShellComponent, QrComponent],
  templateUrl: './host-share.page.html',
  styleUrls: ['./host-share.page.css']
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