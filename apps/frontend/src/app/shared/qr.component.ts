import { Component, ElementRef, ViewChild, effect, input, signal } from '@angular/core';
import QRCode from 'qrcode';

@Component({
  standalone: true,
  selector: 'app-qr',
  template: `
    <canvas #canvasEl style="border-radius:14px; background: white; padding: 10px;"></canvas>
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
  `
})
export class QrComponent {
  value = input<string>('');
  error = signal<string | null>(null);

  @ViewChild('canvasEl', { static: true }) canvasEl!: ElementRef<HTMLCanvasElement>;

  constructor() {
    effect(async () => {
      const v = this.value();
      if (!v) return;

      try {
        this.error.set(null);
        await QRCode.toCanvas(this.canvasEl.nativeElement, v, {
          margin: 1,
          scale: 6
        });
      } catch (e: any) {
        this.error.set(e?.message ?? 'QR render failed');
      }
    });
  }
}
