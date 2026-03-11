import { Injectable, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';

type ResultRow = { optionId: string; count: number };
type CommentRow = { participantId: string; participantName?: string; text: string; createdAt: string };

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private socket: Socket | null = null;

  connected = signal(false);
  participantCount = signal(0);

  activePoll = signal<any | null>(null);
  results = signal<ResultRow[]>([]);
  comments = signal<CommentRow[]>([]);

  // presenter-controlled flag (per poll)
  resultsShared = signal(false);

  // keep last poll id so we can accept events even after status changes
  private lastPollId = signal<string>('');

  //user's name
  participants = signal<{ participantId: string; name: string; joinedAt: string }[]>([]);

  connect() {
    if (this.socket) return;

    this.socket = io(environment.wsUrl, { transports: ['websocket'] });

    this.socket.on('connect', () => this.connected.set(true));
    this.socket.on('disconnect', () => this.connected.set(false));

    // participants count
    this.socket.on('participant_count_updated', (p: any) => {
      this.participantCount.set(Number(p?.count ?? 0));
    });

    // poll started
    this.socket.on('poll_started', (poll: any) => {
      this.activePoll.set(poll);
      this.results.set([]);
      this.comments.set([]);

      const pid = String(poll?.id ?? poll?._id ?? '');
      this.lastPollId.set(pid);

      this.resultsShared.set(!!poll?.resultsShared);
    });

    // poll results
    this.socket.on('poll_results', (payload: any) => {
      const incomingId = String(payload?.pollId ?? '');
      const active = this.activePoll();
      const activeId = active ? String(active.id ?? active._id ?? '') : '';
      const lastId = this.lastPollId();

      // accept if it matches current active poll OR last known poll
      if (!incomingId) return;
      if (incomingId !== activeId && incomingId !== lastId) return;

      this.results.set(payload?.results ?? []);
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
  }

  joinSession(code: string, participantId: string, name?: string) {
  this.connect();
  if (!this.socket) return;

  const c = String(code ?? '').toUpperCase().trim();
  const pid = String(participantId ?? '').trim();
  const n = String(name ?? '').trim();

  if (!c || !pid) return;

  this.socket.emit('join_session', { code: c, participantId: pid, name: n });
}

  leaveSession() {
    if (!this.socket) return;
    this.socket.emit('leave_session');
  }
}