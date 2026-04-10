import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ShellComponent } from '../../shared/shell.component';

@Component({
  standalone: true,
  selector: 'app-join',
  imports: [CommonModule, ShellComponent],
  templateUrl: './join.page.html',
  styleUrls: ['./join.page.css']
})
export class JoinPage {
  raw = signal('');
  error = signal<string | null>(null);

  constructor(public router: Router) {}

  join() {
    this.error.set(null);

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