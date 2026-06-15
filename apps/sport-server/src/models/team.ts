export type TeamInviteStatus = 'pending' | 'accepted' | 'declined';

export type TeamInvite = {
  id: string;
  teamId: string;
  email: string;
  invitedByUserId: string;
  status: TeamInviteStatus;
  createdAt: string;
};

export type Team = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  captainUserId: string;
  memberUserIds: string[];
  createdAt: string;
};

export type TeamJoinRequestStatus = 'pending' | 'accepted' | 'declined';

export type TeamJoinRequest = {
  id: string;
  teamId: string;
  userId: string;
  tournamentId: string;
  status: TeamJoinRequestStatus;
  createdAt: string;
  updatedAt: string;
};

