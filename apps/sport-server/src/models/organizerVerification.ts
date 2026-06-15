export type OrganizerVerificationStatus = 'submitted' | 'under_review' | 'verified' | 'rejected';

export type OrganizerVerification = {
  id: string;
  userId: string;
  organizationName: string;
  note: string;
  status: OrganizerVerificationStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

