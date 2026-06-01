export interface CreatedSession {
  code: string;
}

export interface PollOption {
  _id: string;
  text: string;
  votes: number;
  voters?: { participantId: string; name: string }[];
}

export interface Poll {
  _id: string;
  question: string;
  options: PollOption[];
  ownerId?: string;
  status: 'draft' | 'live' | 'ended';
  resultsShared?: boolean;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
  durationSec?: number;
  endsAt?: string;
}

export interface ActivePollResponse {
  poll?: Poll | null;
}

export interface CommentsResponse {
  comments: {
    createdAt: string; participantId: string; participantName: string; text: string 
}[];
}

export interface Session {
  code: string;
  title: string;
}
export interface DashboardData {
  polls: Poll[];
}
export interface BestWorstResult {
  best: PollOption | null;
  worst: PollOption | null;
}