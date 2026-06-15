export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'participant' | 'organizer' | 'admin';
  organizerVerified: boolean;
  createdAt: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  telegram?: string | null;
  showContactsPublic?: boolean;
};

