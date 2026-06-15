export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type RegistrationTargetType = 'match' | 'tournament';

export type Registration = {
  id: string;
  targetType: RegistrationTargetType;
  targetId: string;
  userId: string;
  teamId?: string;
  mode: 'solo' | 'team';
  status: RegistrationStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

