export type TournamentStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'seeded'
  | 'running'
  | 'finished'
  | 'cancelled';

export type Tournament = {
  id: string;
  title: string;
  description: string;
  sport: string;
  sportSlug: string;
  isTeamSport: boolean;
  maxTeams: number;
  posterUrl?: string | null;
  format: 'round_robin' | 'single_elimination' | 'group_playoffs';
  level: 'amateur' | 'semi_pro' | 'pro';
  location: string;
  registrationDeadline: string;
  startsAt: string;
  organizerUserId: string;
  status: TournamentStatus;
  createdAt: string;
  updatedAt: string;
};

