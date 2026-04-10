import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShellComponent } from '../../shared/shell.component';

@Component({
  standalone: true,
  selector: 'app-landing',
  imports: [CommonModule, RouterLink, ShellComponent],
  templateUrl: './landing.page.html',
  styleUrls: ['./landing.page.css']
})
export class LandingPage {

  selected = '';

  select(which: 'host' | 'join') {
    this.selected = which;
  }

  particles = Array.from({ length: 18 }, (_, i) => {
    const x = `${(i * 37) % 100}%`;
    const y = `${(i * 23) % 100}%`;
    const s = `${8 + (i % 6) * 3}px`;
    const t = `${4 + (i % 7)}s`;

    return { x, y, s, t };
  });

}