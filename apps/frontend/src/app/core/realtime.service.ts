import { Injectable, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';

type ResultRow = { optionId: string; count: number };
type CommentRow = { participantId: string; participantName?: string; text: string; createdAt: string };

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private socket: Socket | null = null;
  connected = signal(false);
  participantCount = signal(0);
  private serverTimeOffset = signal(0);
  activePoll = signal<any | null>(null);
  comments = signal<CommentRow[]>([]);
  results = signal<ResultRow[]>([]);
  resultsShared = signal(false);
  private lastPollId = signal<string>('');

  //user's name
  participants = signal<{ participantId: string; name: string; joinedAt: string }[]>([]);
on(event: string, handler: (data: any) => void) {
  this.socket?.on(event, handler);
}

connect() {
  if (this.socket) return;

 const host = window.location.hostname;
 this.socket = io(`http://${host}:3000`, { transports: ['websocket'] });

    this.socket.on('connect', () => this.connected.set(true));
    this.socket.on('disconnect', () => this.connected.set(false));

    // participants count
    this.socket.on('participant_count_updated', (p: any) => {
      this.participantCount.set(Number(p?.count ?? 0));
    });

    // poll started
  this.socket.on('poll_started', (poll: any) => {
  const currentId = this.lastPollId();
  const incomingId = String(poll?.id ?? poll?._id ?? '');

  // ❗ ignore stale events
  if (currentId && incomingId && incomingId !== currentId) return;
        this.activePoll.set(poll);
      this.comments.set([]);

      const pid = String(poll?.id ?? poll?._id ?? '');
      this.lastPollId.set(pid);

      this.resultsShared.set(!!poll?.resultsShared);
    });
this.socket.on('server_time', (payload: any) => {
  const serverNow = Number(payload?.now ?? Date.now());
  const clientNow = Date.now();

  this.serverTimeOffset.set(serverNow - clientNow);
});
    // poll ended (do NOT clear activePoll/results)
    this.socket.on('poll_ended', (payload: any) => {
      const incomingId = String(payload?.pollId ?? '');
      const cur = this.activePoll();
      const curId = cur ? String(cur.id ?? cur._id ?? '') : '';
      const lastId = this.lastPollId();

      if (!incomingId) return;
      if (incomingId !== curId && incomingId !== lastId) return;

      // keep showing ended poll screen
      this.activePoll.set({
        ...(cur ?? {}),
        status: 'ended',
        endsAt: payload?.endsAt ?? cur?.endsAt ?? null,
        resultsShared: !!payload?.resultsShared
      });

      this.resultsShared.set(!!payload?.resultsShared);
      
    });

    // comment created (live)
    this.socket.on('poll_comment_created', (payload: any) => {
  const incomingId = String(payload?.pollId ?? '');
  const cur = this.activePoll();
  const curId = cur ? String(cur.id ?? cur._id ?? '') : '';
  const lastId = this.lastPollId();

  if (!incomingId) return;
  if (incomingId !== curId && incomingId !== lastId) return;

  const next: CommentRow[] = [
    {
      participantId: String(payload?.participantId ?? ''),
      participantName: String(payload?.participantName ?? ''),
      text: String(payload?.text ?? ''),
      createdAt: String(payload?.createdAt ?? new Date().toISOString())
    },
    ...this.comments()
  ];

  this.comments.set(next);
});

    // results shared (presenter triggers)
    this.socket.on('results_shared', (payload: any) => {
      const incomingId = String(payload?.pollId ?? '');
      const cur = this.activePoll();
      const curId = cur ? String(cur.id ?? cur._id ?? '') : '';
      const lastId = this.lastPollId();

      if (!incomingId) return;
      if (incomingId !== curId && incomingId !== lastId) return;

      this.resultsShared.set(true);

      // keep it also inside activePoll object for UI
      if (cur) {
        this.activePoll.set({ ...cur, resultsShared: true });
      }
    });
    this.socket.on('participants_updated', (payload: any) => {
    this.participants.set(payload?.participants ?? []);
});

this.socket.on('poll_updated', (payload: any) => {

  const poll = payload?.poll;

  if (!poll) return;

  this.activePoll.set(poll);

  localStorage.setItem(
    'activePoll',
    JSON.stringify(poll)
  );

  const rows: ResultRow[] = (poll?.options ?? []).map((opt: any) => ({
    optionId: String(opt._id),
    count: Number(opt.votes ?? 0)
  }));

  this.results.set(rows);
});
  }

async joinSession(
  code: string,
  participantId: string,
  name?: string
) {
  this.connect();

  if (!this.socket) return;

  const c = String(code ?? '').toUpperCase().trim();
  const pid = String(participantId ?? '').trim();
  const n = String(name ?? '').trim();

  if (!c || !pid) return;

  try {

    // ✅ persist participant to backend first
    const res = await fetch(
      `http://${window.location.hostname}:3000/api/sessions/${c}/join`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          participantId: pid,
          name: n
        })
      }
    );

    // ✅ prevent JSON parse crash
    if (!res.ok) {
      const text = await res.text();

      console.error(
        'Failed to join session:',
        res.status,
        text
      );

      return;
    }

    // optional debug
    const data = await res.json();
    console.log('Joined session:', data);

    // ✅ THEN join realtime socket room
    this.socket.emit('join_session', {
      code: c,
      participantId: pid,
      name: n
    });

  } catch (err) {
    console.error('joinSession failed:', err);
  }
}

  leaveSession() {
    if (!this.socket) return;
    this.socket.emit('leave_session');
  }
  getServerNow(): number {
  return Date.now() + this.serverTimeOffset();
}
}