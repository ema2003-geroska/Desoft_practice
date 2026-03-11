import { Component, signal } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { SessionApiService } from '../core/session-api.service';
import { ShellComponent } from '../shared/shell.component';
import { getBestBaseUrl } from '../core/network';

@Component({
  standalone: true,
  selector: 'app-host-create-session',
  imports: [ShellComponent],
  styles: [`
    :host { display:block; }

    .wrap {
      display: grid;
      gap: 18px;
    }

    .heroCard,
    .card {
      border-radius: 24px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
      backdrop-filter: blur(14px);
      box-shadow: 0 18px 60px rgba(0,0,0,0.35);
    }

    .heroCard {
      padding: 22px;
      overflow: hidden;
      position: relative;
    }

    .heroCard::before {
      content: "";
      position: absolute;
      inset: -20%;
      background:
        radial-gradient(520px 280px at 10% 20%, rgba(124,92,255,0.20), transparent 55%),
        radial-gradient(420px 240px at 90% 10%, rgba(34,197,94,0.12), transparent 58%);
      pointer-events: none;
    }

    .heroInner {
      position: relative;
      z-index: 1;
      display: grid;
      gap: 14px;
    }

    .heroTop {
      display:flex;
      align-items:center;
      gap:14px;
      flex-wrap:wrap;
    }

    .logo {
      width: 62px;
      height: 62px;
      border-radius: 18px;
      border: 1px solid rgba(255,255,255,0.16);
      background:
        radial-gradient(18px 18px at 30% 30%, rgba(124,92,255,0.35), transparent 60%),
        radial-gradient(18px 18px at 70% 70%, rgba(34,197,94,0.24), transparent 60%),
        rgba(255,255,255,0.08);
      display: grid;
      place-items: center;
      overflow: hidden;
    }

    .bars {
      display:flex;
      gap:4px;
      align-items:flex-end;
      height:28px;
    }

    .bar {
      width: 7px;
      border-radius: 999px;
      background: rgba(255,255,255,0.92);
      animation: bounce 900ms ease-in-out infinite;
    }

    .bar:nth-child(1) { height: 10px; animation-delay: 0ms; }
    .bar:nth-child(2) { height: 19px; animation-delay: 120ms; }
    .bar:nth-child(3) { height: 13px; animation-delay: 240ms; }
    .bar:nth-child(4) { height: 24px; animation-delay: 360ms; }

    @keyframes bounce {
      0%,100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }

    .heroText {
      display:grid;
      gap:6px;
    }

    .heroTitle {
      margin: 0;
      font-size: clamp(24px, 4vw, 34px);
      font-weight: 1000;
      letter-spacing: -0.3px;
    }

    .heroLead {
      margin: 0;
      opacity: 0.84;
      font-weight: 700;
      line-height: 1.6;
      max-width: 70ch;
    }

    .heroPoints {
      display:grid;
      gap:10px;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      margin-top: 2px;
    }

    .point {
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,0.10);
      background: rgba(0,0,0,0.14);
      padding: 12px;
    }

    .pointTitle {
      font-weight: 950;
      margin: 0 0 4px;
    }

    .pointDesc {
      margin: 0;
      opacity: 0.76;
      font-weight: 700;
      line-height: 1.5;
      font-size: 13px;
    }

    .card {
      padding: 20px;
    }

    .sectionTitle {
      margin: 0 0 14px;
      font-size: 20px;
      font-weight: 1000;
    }

    label {
      font-weight: 900;
      opacity: 0.88;
      display: block;
      margin-bottom: 8px;
    }

   input{
     width:100%;
     padding:12px;
     margin-bottom:14px;
     border-radius:12px;
     border:1px solid rgba(255,255,255,0.18);
     background:rgba(0,0,0,0.2);
     color:white;
     outline:none;
   }

   input:focus{
    border-color:#7c5cff;
    box-shadow:0 0 0 3px rgba(124,92,255,0.2);
   }

    .helper {
      margin-top: 8px;
      opacity: 0.75;
      font-weight: 700;
      line-height: 1.5;
      font-size: 13px;
    }

    .btnRow {
      margin-top: 16px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }

    button {
      border: 1px solid rgba(124,92,255,0.70);
      background: rgba(124,92,255,0.22);
      color: rgba(232,236,255,0.95);
      padding: 11px 15px;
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

    button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
    }

    .btnGhost {
      border-color: rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.06);
    }

    .successBox {
      margin-top: 16px;
      padding: 16px;
      border-radius: 18px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(0,0,0,0.14);
      display:grid;
      gap:10px;
    }

    .successTitle {
      margin: 0;
      font-weight: 1000;
      font-size: 18px;
    }

    .muted {
      opacity: 0.75;
      font-weight: 800;
    }

    .codePill {
      display:inline-flex;
      align-items:center;
      gap:8px;
      padding: 10px 12px;
      border-radius: 999px;
      border: 1px solid rgba(124,92,255,0.28);
      background: rgba(124,92,255,0.14);
      width: fit-content;
      font-weight: 1000;
      letter-spacing: 0.4px;
    }

    .linkBox {
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.10);
      background: rgba(255,255,255,0.04);
      padding: 12px;
      overflow-wrap: anywhere;
      font-weight: 700;
      opacity: 0.9;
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
    <app-shell title="Create Session" subtitle="Start a room, invite your audience, and launch live polls in seconds.">

      <div class="wrap">

        <div class="heroCard">
          <div class="heroInner">
            <div class="heroTop">
              <div class="logo" aria-hidden="true">
                <div class="bars">
                  <span class="bar"></span>
                  <span class="bar"></span>
                  <span class="bar"></span>
                  <span class="bar"></span>
                </div>
              </div>

              <div class="heroText">
                <h2 class="heroTitle">Create your live polling room</h2>
                <p class="heroLead">
                  Give your session a title, generate a room code, and prepare everything for real-time audience engagement.
                  Your participants will join from their phones and vote live while you present.
                </p>
              </div>
            </div>

            <div class="heroPoints">
              <div class="point">
                <p class="pointTitle">Create a room</p>
                <p class="pointDesc">Set up one session for your meeting, class, workshop, or event.</p>
              </div>

              <div class="point">
                <p class="pointTitle">Build your polls</p>
                <p class="pointDesc">Add questions and options in a simple and fast flow.</p>
              </div>

              <div class="point">
                <p class="pointTitle">Share and engage</p>
                <p class="pointDesc">Invite participants with a room code or QR code and watch responses arrive live.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h3 class="sectionTitle">Session details</h3>

          <label>Session title</label>
          <input
            [value]="title()"
            (input)="title.set(($any($event.target).value || '').toString())"
            placeholder="e.g. Weekly Meeting"
          />

          <p class="helper">
            Choose a clear title so your audience immediately knows which room they are joining.
          </p>

          <div class="btnRow">
            <button type="button" class="btnGhost" (click)="router.navigate(['/'])">
              ← Back
            </button>

            <button type="button" (click)="create()" [disabled]="loading() || !title().trim()">
              @if (loading()) { Creating... } @else { Create session }
            </button>
          </div>

          @if (error()) {
            <div class="errorBox">{{ error() }}</div>
          }

          @if (createdCode()) {
            <div class="successBox">
              <p class="successTitle">✅ Session created successfully</p>

              <div class="codePill">
                Session code: <b>{{ createdCode() }}</b>
              </div>

              <p class="muted" style="margin:0;">
                Your room is ready. Next, create a poll and prepare it for sharing with your audience.
              </p>

              @if (joinUrl()) {
                <div>
                  <p class="muted" style="margin:0 0 8px;">Join link preview</p>
                  <div class="linkBox">{{ joinUrl() }}</div>
                </div>
              }

              <div class="btnRow" style="margin-top:4px;">
                <button
                  type="button"
                  (click)="router.navigate(['/host', createdCode()!, 'poll'])"
                >
                  Create poll
                </button>
              </div>
            </div>
          }
        </div>

      </div>

    </app-shell>
  `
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