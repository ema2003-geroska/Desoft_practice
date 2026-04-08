import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

function apiBase() {
  const host = window.location.hostname;
  return `http://${host}:3000`;
}

@Injectable({ providedIn: 'root' })
export class PollApiService {
constructor(private http: HttpClient) {}

 async createPoll(code: string, dto: { question: string; options: string[] }) {
  const res = await fetch(`${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto)
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

  async startPoll(code: string, pollId: string, durationSec: number) {
  const res = await fetch(
    `${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls/${encodeURIComponent(pollId)}/start`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }, // no token
      body: JSON.stringify({ durationSec })
    }
  );
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  async getActivePoll(code: string) {
    const res = await fetch(`${apiBase()}/api/sessions/${encodeURIComponent(code)}/active-poll`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  // ✅ ADD THIS (this fixes your error)
  async getPoll(code: string, pollId: string) {
    const res = await fetch(
      `${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls/${encodeURIComponent(pollId)}`
    );
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }
getLastPoll(code: string) {
  return this.http.get<any>(`${apiBase()}/api/polls/last/${code}`);
}

 async vote(
  pollId: string,
  optionId: string,
  participantId: string,
  name: string,
  sessionCode: string // ✅ ADD
) {
  const res = await fetch(`${apiBase()}/api/polls/${encodeURIComponent(pollId)}/votes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pollId,
      optionId,
      participantId,
      name,
      sessionCode // ✅ correct
    })
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

  async endPoll(code: string, pollId: string) {
    const res = await fetch(
      `${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls/${encodeURIComponent(pollId)}/end`,
      { method: 'POST' }
    );
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }
 async submitComment(pollId: string, participantId: string, text: string, participantName: string) {
  const res = await fetch(`${apiBase()}/api/polls/${encodeURIComponent(pollId)}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ participantId, participantName, text })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async getComments(code: string, pollId: string) {
  const res = await fetch(
    `${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls/${encodeURIComponent(pollId)}/comments`
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async shareResults(code: string, pollId: string) {
  const res = await fetch(
    `${apiBase()}/api/sessions/${encodeURIComponent(code)}/polls/${encodeURIComponent(pollId)}/share-results`,
    { method: 'POST' }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
 }

 //save poll
async savePoll(pollId: string) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Not logged in');

  const res = await fetch(`${apiBase()}/api/polls/save/${encodeURIComponent(pollId)}`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}` 
    },
    credentials: 'include'
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async getMyPolls() {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Not logged in');

  const res = await fetch(`${apiBase()}/api/polls/my`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include'
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

//delete poll in dashboard
async deletePoll(id:string){
  const token = localStorage.getItem('token');

  const res = await fetch(`http://localhost:3000/api/polls/${id}`,{
    method:'DELETE',
    headers:{
      'Authorization': `Bearer ${token}`
    }
  });

  if(!res.ok){
    throw new Error('Delete failed');
  }

  return res.json();
}
}