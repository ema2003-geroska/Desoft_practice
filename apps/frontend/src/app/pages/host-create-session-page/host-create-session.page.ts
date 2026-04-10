import { Component, signal } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { SessionApiService } from '../../core/session-api.service';
import { ShellComponent } from '../../shared/shell.component';
import { getBestBaseUrl } from '../../core/network';

@Component({
  standalone: true,
  selector: 'app-host-create-session',
  imports: [ShellComponent],
  templateUrl: './host-create-session.page.html',
  styleUrls: ['./host-create-session.page.css']
})
export class HostCreateSessionPage {
  title = signal('My Session');
  loading = signal(false);
  error = signal<string | null>(null);
  createdCode = signal<string | null>(null);
  joinUrl = signal<string>('');

  constructor(
    private api: SessionApiService,
    private route: ActivatedRoute,
    public router: Router
  ) {
    const existing = String(this.route.snapshot.queryParamMap.get('code') ?? '').toUpperCase();
    if (existing) {
      this.createdCode.set(existing);

      const base = getBestBaseUrl();
      const url = `${base}/s/${existing}`;
      this.joinUrl.set(url);
    }
  }

  async create() {
    this.loading.set(true);
    this.error.set(null);
    this.createdCode.set(null);

    try {
      const res = await this.api.createSession(this.title().trim());
      this.createdCode.set(res.code);

      const base = getBestBaseUrl();
      const url = `${base}/s/${res.code}`;
      this.joinUrl.set(url);
    } catch (e: any) {
      this.error.set(e?.message ?? 'Failed to create session');
    } finally {
      this.loading.set(false);
    }
  }
}