import { apiClient } from '@shared/api/apiClient';

export type OrganizerVerificationDto = {
  id: string;
  userId: string;
  organizationName: string;
  note: string;
  status: 'submitted' | 'under_review' | 'verified' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

export async function submitOrganizerVerification(payload: {
  organizationName: string;
  note: string;
}): Promise<OrganizerVerificationDto> {
  const res = await apiClient.post<OrganizerVerificationDto>('/organizer/verification', payload);
  return res.data;
}

export async function getMyOrganizerVerification(): Promise<OrganizerVerificationDto | null> {
  const res = await apiClient.get<OrganizerVerificationDto | null>('/organizer/verification/me');
  return res.data;
}
