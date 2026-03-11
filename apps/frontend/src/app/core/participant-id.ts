const KEY = 'pulselive:participantId';

export function getParticipantId(): string {
  try {
    const existing = sessionStorage.getItem(KEY);
    if (existing) return existing;

    const id =
      (globalThis.crypto?.randomUUID?.() ?? `pid_${Math.random().toString(16).slice(2)}_${Date.now()}`);

    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    // fallback (very rare)
    return `pid_${Math.random().toString(16).slice(2)}_${Date.now()}`;
  }
}
