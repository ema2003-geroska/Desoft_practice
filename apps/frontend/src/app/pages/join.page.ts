import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellComponent } from '../shared/shell.component';

@Component({
  standalone: true,
  selector: 'app-join',
  imports: [CommonModule, ShellComponent],
  styles: [`
    .card {
      border-radius: 22px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
      backdrop-filter: blur(12px);
      box-shadow: 0 18px 60px rgba(0,0,0,0.35);
      padding: 18px;
    }

    .row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }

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

    .hint { margin-top: 8px; opacity: 0.75; font-weight: 700; font-size: 13px; }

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
    <app-shell title="Join Poll" subtitle="Enter your name, then paste the room link or session code.">

      <div class="card">

        <!-- ✅ NEW: name input -->
        <label>What’s your name?</label>
        <input
          [value]="name()"
          (input)="name.set(($any($event.target).value || '').toString())"
          placeholder="e.g. Ema"
          maxlength="32"
        />

        <div style="height:12px;"></div>

        <label>Session code or link</label>
        <input
          [value]="raw()"
          (input)="raw.set(($any($event.target).value || '').toString())"
          placeholder="e.g. FTZ9U7  or  http://192.168.x.x:4200/s/FTZ9U7"
        />

        <div class="hint">
          Tip: It's faster to just scan the QR code.
        </div>

        <div class="row" style="margin-top:14px;">
          <button type="button" class="btnGhost" (click)="router.navigate(['/'])">
            ← Back
          </button>

          <button
            type="button"
            (click)="join()"
            [disabled]="!raw().trim() || !name().trim()"
          >
            Join
          </button>
        </div>

        @if (error()) {
          <div class="errorBox">{{ error() }}</div>
        }
      </div>

    </app-shell>
  `
})
export class JoinPage {
  raw = signal('');
  name = signal(localStorage.getItem('pulselive:name') ?? '');
  error = signal<string | null>(null);

  constructor(public router: Router) {}

  join() {
    this.error.set(null);

    const n = this.name().trim();
    if (!n) {
      this.error.set('Please enter your name.');
      return;
    }

    // save name for RoomPage to read later
    localStorage.setItem('pulselive:name', n.slice(0, 32));

    const v = this.raw().trim();
    if (!v) return;

    // Accept either CODE or full URL containing /s/CODE
    let code = v.toUpperCase();

    try {
      if (v.includes('://')) {
        const u = new URL(v);
        const parts = u.pathname.split('/').filter(Boolean);
        const idx = parts.findIndex(x => x.toLowerCase() === 's');
        if (idx >= 0 && parts[idx + 1]) code = parts[idx + 1].toUpperCase();
      } else {
        const parts = v.split('/').filter(Boolean);
        const idx = parts.findIndex(x => x.toLowerCase() === 's');
        if (idx >= 0 && parts[idx + 1]) code = parts[idx + 1].toUpperCase();
      }
    } catch {
      code = v.toUpperCase();
    }

    // Basic validation
    code = code.replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (code.length < 4) {
      this.error.set('Please enter a valid session code (example: FTZ9U7).');
      return;
    }

    this.router.navigate(['/s', code]);
  }
}