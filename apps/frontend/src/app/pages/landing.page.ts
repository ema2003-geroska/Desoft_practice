import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShellComponent } from '../shared/shell.component';

@Component({
  standalone: true,
  selector: 'app-landing',
  imports: [CommonModule, RouterLink, ShellComponent],
  styles: [`
  :host { display:block; }

  .bg {
  position: relative;
  height: 100dvh;
  overflow: hidden;
  border-radius: 18px;
  padding: 0; /* ✅ remove extra padding that can cause clipping */
}

    .bg::before {
      content: "";
      position: absolute;
      inset: -40%;
      background:
        radial-gradient(900px 520px at 15% 20%, rgba(124,92,255,0.34), transparent 55%),
        radial-gradient(760px 460px at 80% 30%, rgba(34,197,94,0.22), transparent 58%),
        radial-gradient(900px 520px at 55% 90%, rgba(59,130,246,0.16), transparent 60%),
        linear-gradient(120deg, rgba(10,14,28,1), rgba(6,10,22,1));
      filter: blur(0px);
      animation: drift 12s ease-in-out infinite alternate;
      opacity: 1;
    }

    .bg::after {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(900px 420px at 50% 50%, rgba(255,255,255,0.05), transparent 60%);
      pointer-events: none;
    }

    @keyframes drift {
      0% { transform: translate3d(-2%, -1%, 0) scale(1.02); }
      100% { transform: translate3d(2%, 1%, 0) scale(1.05); }
    }

    /* Floating particles */
    .particles {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .p {
      position: absolute;
      width: var(--s);
      height: var(--s);
      border-radius: 999px;
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(255,255,255,0.0) 60%);
      opacity: 0.22;
      left: var(--x);
      top: var(--y);
      filter: blur(0.2px);
      animation: float var(--t) ease-in-out infinite;
      transform: translate3d(0,0,0);
    }

    @keyframes float {
      0% { transform: translate3d(0, 0, 0); }
      50% { transform: translate3d(0, -18px, 0); opacity: 0.28; }
      100% { transform: translate3d(0, 0, 0); }
    }

    /* Center hero */
    .center {
      position: relative;
      z-index: 2;
      display: grid;
      place-items: center;
      padding: 22px;
    }

    /* Glass card + hover */
    .heroCard {
      width: min(920px, 100%);
      border-radius: 26px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
      backdrop-filter: blur(14px);
      box-shadow: 0 18px 60px rgba(0,0,0,0.36);
      padding: 28px;
      transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
      animation: fadeUp .5s ease both;
    }

    .heroCard:hover {
      transform: translateY(-2px);
      border-color: rgba(255,255,255,0.18);
      box-shadow: 0 22px 70px rgba(0,0,0,0.44);
    }

    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* Top logo block (animated bar-chart) */
    .logoWrap {
      display: grid;
      justify-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }

    .logo {
      width: 54px;
      height: 54px;
      border-radius: 18px;
      border: 1px solid rgba(255,255,255,0.16);
      background:
        radial-gradient(18px 18px at 30% 30%, rgba(124,92,255,0.35), transparent 60%),
        radial-gradient(18px 18px at 70% 70%, rgba(34,197,94,0.25), transparent 60%),
        rgba(255,255,255,0.08);
      display: grid;
      place-items: center;
      overflow: hidden;
      position: relative;
    }

    .bars {
      display: flex;
      gap: 4px;
      align-items: flex-end;
      height: 26px;
    }
    .bar {
      width: 6px;
      border-radius: 6px;
      background: rgba(255,255,255,0.92);
      opacity: 0.9;
      animation: bounce 900ms ease-in-out infinite;
    }
    .bar:nth-child(1) { height: 10px; animation-delay: 0ms;   opacity: 0.85; }
    .bar:nth-child(2) { height: 18px; animation-delay: 120ms; }
    .bar:nth-child(3) { height: 13px; animation-delay: 240ms; opacity: 0.88; }
    .bar:nth-child(4) { height: 22px; animation-delay: 360ms; }

    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }

    .brand {
      font-weight: 1000;
      font-size: 22px;
      letter-spacing: 0.2px;
      margin: 0;
    }
    .tagline {
      margin: 0;
      opacity: 0.78;
      font-weight: 700;
      font-size: 13px;
    }

    /* Main text center */
    .title {
      margin: 18px 0 10px;
      font-size: clamp(30px, 4.3vw, 44px);
      font-weight: 1000;
      text-align: center;
      letter-spacing: -0.5px;
    }

    .lead {
      margin: 0 auto;
      opacity: 0.88;
      line-height: 1.7;
      max-width: 76ch;
      font-size: 15px;
      text-align: center;
      font-weight: 600;
    }

    /* Buttons same size */
    .actions {
      margin-top: 18px;
      display: grid;
      grid-template-columns: repeat(2, minmax(180px, 220px));
      gap: 14px;
      justify-content: center;
    }

   .btn {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  height: 46px;
  border-radius: 14px;
  font-weight: 1000;
  text-decoration: none;
  border: 1px solid rgba(124,92,255,0.70);
  background: rgba(124,92,255,0.22);
  color: rgba(232,236,255,0.95);
  transition: transform .12s ease, background .12s ease, border-color .12s ease, opacity .12s ease;
}

.myPollsBtn{
margin-top:20px;
display:block;
margin-left:auto;
margin-right:auto;

border:1px solid rgba(255,255,255,0.2);
background:rgba(255,255,255,0.08);

padding:12px 22px;
border-radius:16px;

font-weight:900;
cursor:pointer;
transition:.2s;
}

.myPollsBtn:hover{
background:rgba(124,92,255,0.2);
border-color:rgba(124,92,255,0.7);
}

.btn:hover {
  transform: translateY(-1px);
  background: rgba(124,92,255,0.28);
  border-color: rgba(124,92,255,0.82);
}


    /* Steps (modern) */
    .steps {
      margin-top: 22px;
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    }

    .step {
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(0,0,0,0.16);
      padding: 14px;
      display: grid;
      gap: 8px;
      transition: transform .14s ease, background .14s ease, border-color .14s ease;
    }
    .step:hover {
      transform: translateY(-1px);
      background: rgba(255,255,255,0.06);
      border-color: rgba(255,255,255,0.18);
    }

    .stepTop {
      display: flex;
      gap: 10px;
      align-items: center;
      font-weight: 1000;
    }

    .badge {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      display: grid;
      place-items: center;
      font-weight: 1000;
      background: rgba(124,92,255,0.22);
      border: 1px solid rgba(124,92,255,0.35);
    }

    .stepTitle {
      font-size: 14px;
      letter-spacing: 0.2px;
    }

    .stepDesc {
      margin: 0;
      opacity: 0.78;
      font-weight: 650;
      line-height: 1.5;
      font-size: 13px;
    }

    .footer {
      margin-top: 18px;
      text-align: center;
      opacity: 0.65;
      font-size: 13px;
      font-weight: 700;
    }
.bg { height: 100dvh; }
:host { height: 100dvh; overflow: hidden; }
/* ✅ ensure content fits without scrolling */
.center {
  height: 100%;
  padding: 14px;
}

.heroCard {
  max-height: calc(100dvh - 28px);
  overflow: hidden;        /* no scroll */
  padding: 22px;
}

.steps {
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

/* ✅ phone layout: 1 column, smaller spacing */
@media (max-width: 480px) {
  .heroCard { padding: 16px; }
  .title { margin: 14px 0 8px; }
  .lead { font-size: 13px; line-height: 1.55; }

  .actions {
    grid-template-columns: 1fr;   /* buttons full width */
    gap: 10px;
  }

  .btn {
    width: 100%;
    max-width: 360px;
    margin: 0 auto;
  }

  .steps {
    grid-template-columns: 1fr;   /* steps stack */
    gap: 10px;
    margin-top: 16px;
  }

  .step { padding: 12px; }
}
.heroCard {
  max-height: calc(100dvh - 28px);
  overflow: hidden; /* keep page stable */
  display: flex;
  flex-direction: column;
}

/* Make steps take remaining space and scroll internally */
.steps {
  flex: 1 1 auto;
  overflow: auto;
  padding-right: 6px; /* room for scrollbar on desktop */
}

/* Mobile: keep steps in 1 column and ensure scroll works nicely */
@media (max-width: 480px) {
  .steps { grid-template-columns: 1fr; }
}
  `],
  template: `
    <app-shell [title]="''" [subtitle]="''">
      <div class="bg">
        <div class="particles">
          @for (p of particles; track p) {
            <span
              class="p"
              [style.--x]="p.x"
              [style.--y]="p.y"
              [style.--s]="p.s"
              [style.--t]="p.t"
            ></span>
          }
        </div>

        <div class="center">
          <div class="heroCard">

            <div class="logoWrap">
              <div class="logo" aria-hidden="true">
                <div class="bars">
                  <span class="bar"></span>
                  <span class="bar"></span>
                  <span class="bar"></span>
                  <span class="bar"></span>
                </div>
              </div>

              <p class="brand">PulseLive</p>
              <p class="tagline">Real-time audience engagement platform</p>
            </div>

            <h1 class="title">Run live polls in seconds.</h1>

            <p class="lead">
              PulseLive is a real-time polling platform that allows presenters, educators, and event hosts
              to engage their audience instantly. Create a session, build a poll, share a QR code,
              and watch results update live.
            </p>

           <div class="actions">
             <a
              class="btn"
              [class.isSelected]="selected==='host'"
              [routerLink]="['/host']"
              (click)="select('host')">Create Poll</a>

             <a
             class="btn"
             [class.isSelected]="selected==='join'"
             [routerLink]="['/join']"
             (click)="select('join')">Join Poll</a>
            
             <a
            class="btn"
            routerLink="/auth/login">
            My polls
            </a>
           </div>

            <!-- Modern steps block (added back) -->
            <div class="steps">
              <div class="step">
                <div class="stepTop"><span class="badge">1</span><span class="stepTitle">Build your poll</span></div>
                <p class="stepDesc">Create a question and options in seconds.</p>
              </div>

              <div class="step">
                <div class="stepTop"><span class="badge">2</span><span class="stepTitle">Share QR code</span></div>
                <p class="stepDesc">Let participants join instantly from any device.</p>
              </div>

              <div class="step">
                <div class="stepTop"><span class="badge">3</span><span class="stepTitle">Participants join the room</span></div>
                <p class="stepDesc">They enter the session and wait for the poll to start.</p>
              </div>

              <div class="step">
                <div class="stepTop"><span class="badge">4</span><span class="stepTitle">Participants choose options</span></div>
                <p class="stepDesc">Fast voting UI designed for mobile.</p>
              </div>

              <div class="step">
                <div class="stepTop"><span class="badge">5</span><span class="stepTitle">Watch live results</span></div>
                <p class="stepDesc">Presenter sees real-time charts as votes arrive.</p>
              </div>

              <div class="step">
                <div class="stepTop"><span class="badge">6</span><span class="stepTitle">Participants can leave a comment</span></div>
                <p class="stepDesc">Optional feedback after voting (next feature).</p>
              </div>
            </div>

            <div class="footer">
              Built by <b>Ema</b>
            </div>
          </div>
        </div>
      </div>
    </app-shell>
  `
})
export class LandingPage {
selected = '';
select(which: 'host' | 'join') { this.selected = which; }

particles = Array.from({ length: 18 }, (_, i) => {
    const x = `${(i * 37) % 100}%`;
    const y = `${(i * 23) % 100}%`;
    const s = `${8 + (i % 6) * 3}px`;
    const t = `${4 + (i % 7)}s`;
    return { x, y, s, t };
});
}