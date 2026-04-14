import type { Server, Socket } from 'socket.io';
import { PollModel } from '../models/poll.model';

type JoinPayload = { code: string; participantId: string; name?: string };

// sessionCode -> Map(participantId -> { name, joinedAt })
const participantsBySession = new Map<string, Map<string, { name: string; joinedAt: string }>>();

function roomName(code: string) {
  return `session:${code}`;
}

function sanitizeName(raw: any) {
  const s = String(raw ?? '').trim();
  if (!s) return 'Guest';
  return s.slice(0, 32);
}

function emitParticipants(io: Server, code: string) {
  const map = participantsBySession.get(code) ?? new Map<string, { name: string; joinedAt: string }>();

  const participants = Array.from(map.entries()).map(([participantId, value]) => ({
    participantId,
    name: value.name,
    joinedAt: value.joinedAt
  }));

  io.to(roomName(code)).emit('participants_updated', { participants });
}

export function setupRealtime(io: Server) {
  io.on('connection', (socket: Socket) => {
    socket.on('join_session', async (payload: JoinPayload) => {
  const code = String(payload?.code ?? '').trim().toUpperCase();
  const participantId = String(payload?.participantId ?? '').trim();
  const name = sanitizeName(payload?.name);

  if (!code || !participantId) return;

  socket.data.sessionCode = code;
  socket.data.participantId = participantId;
  socket.data.participantName = name;

  socket.join(roomName(code));
  socket.emit('server_time', {
  now: Date.now()
});

  if (!participantsBySession.has(code)) {
    participantsBySession.set(code, new Map<string, { name: string; joinedAt: string }>());
  }

  const map = participantsBySession.get(code)!;
  const existing = map.get(participantId);

  map.set(participantId, {
    name,
    joinedAt: existing?.joinedAt ?? new Date().toISOString()
  });

const count = Array.from(map.keys()).filter(
  id => !id.startsWith('presenter-')).length;
  io.to(roomName(code)).emit('participant_count_updated', { count });

  emitParticipants(io, code);

  // 🔹 NEW: emit active poll if one is live
  const activePoll = await PollModel.findOne({ sessionCode: code, status: 'live' });
  if (activePoll) {
    socket.emit('poll:update', activePoll.toObject());
  }
});

    socket.on('leave_session', () => {
      cleanupParticipant(io, socket);
    });

    socket.on('disconnect', () => {
      cleanupParticipant(io, socket);
    });
  });
}

function cleanupParticipant(io: Server, socket: Socket) {
  const code = socket.data.sessionCode as string | undefined;
  const participantId = socket.data.participantId as string | undefined;

  if (!code || !participantId) return;

  const map = participantsBySession.get(code);
  if (map) {
    map.delete(participantId);

const count = Array.from(map.keys()).filter(
  id => !id.startsWith('presenter-')
).length;
    io.to(roomName(code)).emit('participant_count_updated', { count });

    emitParticipants(io, code);

    if (map.size === 0) {
      participantsBySession.delete(code);
    }
  }

  socket.leave(roomName(code));
  socket.data.sessionCode = undefined;
  socket.data.participantId = undefined;
  socket.data.participantName = undefined;
}