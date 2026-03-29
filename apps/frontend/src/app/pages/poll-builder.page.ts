import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ShellComponent } from '../shared/shell.component';
import { PollApiService } from '../core/poll-api.service';

@Component({
  standalone: true,
  selector: 'app-poll-builder',
  imports: [CommonModule, RouterLink, ShellComponent],
  styles: [`
    .card2 {
      border-radius: 20px;
      border: 1px solid rgba(255,255,255,0.10);
      background: rgba(255,255,255,0.05);
      backdrop-filter: blur(12px);
      padding: 16px;
      box-shadow: 0 18px 60px rgba(0,0,0,0.35);
    }

    .topRow {
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }

    .chip {
      display:inline-flex; align-items:center; gap:8px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(0,0,0,0.18);
      padding: 8px 10px;
      border-radius: 999px;
      font-weight: 900;
      font-size: 13px;
      color: rgba(232,236,255,0.92);
    }

    .formGrid { display:grid; gap: 12px; }

    label {
      display:block;
      font-weight: 900;
      margin: 0 0 6px;
      color: rgba(232,236,255,0.9);
    }

    .input {
      width: 100%;
      padding: 12px 12px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.22);
      color: rgba(232,236,255,0.95);
      outline: none;
      font-weight: 800;
    }
    .input:focus {
      border-color: rgba(124,92,255,0.65);
      box-shadow: 0 0 0 4px rgba(124,92,255,0.18);
    }

    .optRow {
      display:flex;
      align-items:center;
      gap: 10px;
    }

    .swatch {
      width: 12px;
      height: 12px;
      border-radius: 4px;
      flex: 0 0 auto;
    }

    .optWrap {
      position: relative;
      flex: 1 1 auto;
    }

    .optInput {
      width: 100%;
      padding: 12px 12px 12px 40px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.22);
      color: rgba(232,236,255,0.95);
      outline: none;
      font-weight: 800;
    }
    .optInput:focus {
      border-color: rgba(124,92,255,0.65);
      box-shadow: 0 0 0 4px rgba(124,92,255,0.18);
    }

    .optAccent {
      position:absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 16px;
      height: 16px;
      border-radius: 6px;
      opacity: 0.95;
    }

    .muted { opacity: 0.75; font-weight: 700; }

    .btnRow {
      display:flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 14px;
      align-items: center;
    }

    .btn {
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.08);
      color: rgba(232,236,255,0.95);
      padding: 11px 14px;
      border-radius: 14px;
      font-weight: 1000;
      cursor: pointer;
      text-decoration: none;
      display:inline-flex;
      align-items:center;
      justify-content:center;
      gap: 8px;
      transition: transform .06s ease, background .08s ease, border-color .08s ease;
    }
    .btn:hover { transform: translateY(-1px); background: rgba(255,255,255,0.10); }

    .btnPrimary {
      border-color: rgba(124,92,255,0.75);
      background: rgba(124,92,255,0.22);
    }

    .btnDanger {
      border-color: rgba(255,92,122,0.55);
      background: rgba(255,92,122,0.14);
    }

    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
    }

    .divider {
      height: 1px;
      background: rgba(255,255,255,0.10);
      margin: 10px 0;
    }

    .errorBox {
      margin-top: 10px;
      border-radius: 14px;
      border: 1px solid rgba(255,92,122,0.45);
      background: rgba(255,92,122,0.10);
      padding: 10px 12px;
      font-weight: 900;
      color: #ffb3c0;
    }
  `],
  template: `
    <app-shell title="Create Poll" subtitle="Write a question, add options, then start it.">

      <div class="card2">
        <div class="topRow">
          <span class="chip">Session code: <b>{{ code() }}</b></span>

          <a class="btn" [routerLink]="['/host']">← Back</a>
        </div>

        <div class="divider"></div>

        <div class="formGrid">
          <div>
            <label>Question</label>
            <input
              class="input"
              [value]="question()"
              (input)="question.set(($any($event.target)).value)"
              placeholder="e.g. Which feature should we build next?"
            />
            <p class="muted" style="margin:8px 0 0;">Tip: keep it short so it looks great on the big screen.</p>
          </div>

          <div class="topRow" style="margin:0;">
            <label style="margin:0;">Options</label>
            <button class="btn btnPrimary" type="button" (click)="addOption()">＋ Add option</button>
          </div>

          <div style="display:grid; gap:10px;">
            @for (opt of options(); track $index) {
              <div class="optRow">
                <div class="optWrap">
                  <span class="optAccent" [style.background]="colorForIndex($index)"></span>
                  <input
                    class="optInput"
                    [value]="opt"
                    (input)="setOption($index, ($any($event.target)).value)"
                    placeholder="Option text"
                  />
                </div>

                <button
                  class="btn btnDanger"
                  type="button"
                  (click)="removeOption($index)"
                  [disabled]="options().length <= 2"
                  title="Remove option"
                >
                  Remove
                </button>
              </div>
            }
          </div>

          @if (error()) {
            <div class="errorBox">{{ error() }}</div>
          }

          <div class="btnRow">
            <button class="btn btnPrimary" type="button" (click)="save(false)" [disabled]="saving() || !canSave()">
              @if (saving()) { Saving… } @else { Save & Go to Share }
            </button>

            <button class="btn" type="button" (click)="save(true)" [disabled]="saving() || !canSave()">
              Save & Add Another
            </button>

            @if (!canSave()) {
              <span class="muted">Add a question + at least 2 options.</span>
            }
          </div>
        </div>
      </div>

    </app-shell>
  `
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