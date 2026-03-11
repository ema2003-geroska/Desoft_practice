import { Component, input } from '@angular/core';

@Component({
  standalone: true,
  selector: 'app-shell',
  styles: [`
    .page {
  height: 100dvh;            
  min-height: 100dvh;
  display: grid;
  place-items: start center;
  padding: 28px 14px;
  overflow: auto;            
  -webkit-overflow-scrolling: touch;
}

    .wrap {
      width: 100%;
      max-width: 860px;
      display: grid;
      gap: 14px;
    }

    .content {
      padding: 22px;
      border-radius: 20px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.10);
      backdrop-filter: blur(10px);
    }

    h1 { 
      margin: 0 0 6px; 
      font-size: 22px; 
      font-weight: 900;
    }

    .subtitle { 
      margin: 0 0 16px; 
      opacity: 0.75; 
      font-weight: 600;
    }
  `],
  template: `
    <div class="page">
      <div class="wrap">

        <div class="content">
          @if (title()) {
            <h1>{{ title() }}</h1>
          }

          @if (subtitle()) {
            <p class="subtitle">{{ subtitle() }}</p>
          }

          <ng-content></ng-content>
        </div>

      </div>
    </div>
  `
})
export class ShellComponent {
  title = input<string>('PulseLive');
  subtitle = input<string>('');
}