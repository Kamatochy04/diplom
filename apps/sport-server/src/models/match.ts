export type MatchStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'full'
  | 'in_progress'
  | 'finished'
  | 'cancelled';

export type Match = {
  id: string;
  title: string;
  description: string;
  sport: string;
  date: string;
  location: string;
  format: 'solo' | 'team' | 'both';
  capacity: number;
  organizerUserId: string;
  participantUserIds: string[];
  teamIds: string[];
  status: MatchStatus;
  createdAt: string;
  updatedAt: string;
  homeScore?: number | null;
  awayScore?: number | null;
  resultRecordedAt?: string | null;
};

