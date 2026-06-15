export type TournamentMatchStatus = 'scheduled' | 'finished';

export type TournamentMatch = {
  id: string;
  tournamentId: string;
  homeTeamId: string | null;
  awayTeamId: string | null;
  startsAt: string;
  status: TournamentMatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  winnerTeamId: string | null;
  loserTeamId: string | null;
  createdAt: string;
  updatedAt: string;
};
