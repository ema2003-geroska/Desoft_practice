export type PollOption = { _id: string; text: string };
export type Poll = {
  id: string;
  sessionCode: string;
  type: 'MCQ' | 'YES_NO';
  question: string;
  options: PollOption[];
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED';
};

export type PollResult = { optionId: string; text: string; count: number };
