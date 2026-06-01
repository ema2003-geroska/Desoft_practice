const KEY = 'pulselive:participantId';

export function getParticipantId(): string {

  try {

    let existing = localStorage.getItem(KEY);

    if (existing) {
      return existing;
    }

    const id =
      globalThis.crypto?.randomUUID?.() ??
      `pid_${Math.random().toString(16).slice(2)}_${Date.now()}`;

    localStorage.setItem(KEY, id);

    return id;

  } catch {

    return `pid_${Math.random().toString(16).slice(2)}_${Date.now()}`;
  }
}