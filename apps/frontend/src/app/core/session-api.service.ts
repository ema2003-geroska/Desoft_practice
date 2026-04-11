import { Injectable } from '@angular/core';
import { getBestBaseUrl } from './network';

function apiBase() {
  const host = window.location.hostname;
  return `http://${host}:3000`;
}

@Injectable({ providedIn: 'root' })
export class SessionApiService {

  async createSession(title: string) {
    const res = await fetch(`${apiBase()}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });

    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  async getSession(code: string) {
    const res = await fetch(`${apiBase()}/api/sessions/${encodeURIComponent(code)}`);

    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

}