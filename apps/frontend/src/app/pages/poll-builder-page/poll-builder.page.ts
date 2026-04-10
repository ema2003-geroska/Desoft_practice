import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ShellComponent } from '../../shared/shell.component';
import { PollApiService } from '../../core/poll-api.service';

@Component({
  standalone: true,
  selector: 'app-poll-builder',
  imports: [CommonModule, RouterLink, ShellComponent],
  templateUrl: './poll-builder.page.html',
  styleUrls: ['./poll-builder.page.css']
})
export class PollBuilderPage {
  code = signal('');
  question = signal('');
  options = signal<string[]>(['', '']);
  saving = signal(false);
  error = signal<string | null>(null);

  // same palette as charts
  private palette = [
    '#ef4444','#3b82f6', '#22c55e', '#f59e0b', '#a855f7',
    '#06b6d4', '#f97316', '#14b8a6', '#e11d48', '#84cc16'
  ];

  colorForIndex(i: number) {
    return this.palette[i % this.palette.length];
  }

  canSave = computed(() => {
    const q = this.question().trim();
    const opts = this.options().map(o => o.trim()).filter(Boolean);
    return q.length > 0 && opts.length >= 2;
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: PollApiService
  ) {
    const c = String(this.route.snapshot.paramMap.get('code') ?? '').toUpperCase();
    this.code.set(c);
  }

  addOption() {
    this.options.set([...this.options(), '']);
  }

  removeOption(i: number) {
    const next = [...this.options()];
    next.splice(i, 1);
    this.options.set(next.length >= 2 ? next : ['', '']);
  }

  setOption(i: number, v: string) {
    const next = [...this.options()];
    next[i] = v;
    this.options.set(next);
  }

  async save(addAnother: boolean) {
    if (!this.canSave()) return;

    this.saving.set(true);
    this.error.set(null);

    try {
      const payload = {
        question: this.question().trim(),
        options: this.options().map(o => o.trim()).filter(Boolean)
      };

      const res = await this.api.createPoll(this.code(), payload);
      console.log('CREATE POLL RESPONSE:', res); // 👈 ADD THIS

      if (addAnother) {
        this.question.set('');
        this.options.set(['', '']);
      } else {
     if (!res?.id) {
       throw new Error('pollId missing from backend');
      }

this.router.navigate(['/host', this.code(), 'share'], { 
  queryParams: { pollId: res.id } 
});      }
    } catch (e: any) {
      this.error.set(e?.message ?? 'Failed to create poll');
    } finally {
      this.saving.set(false);
    }
  }
}