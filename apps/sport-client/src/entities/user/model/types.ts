export type User = {
  id: string;
  name: string;
  email: string;
  role?: 'participant' | 'organizer' | 'admin';
  organizerVerified?: boolean;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  telegram?: string | null;
  showContactsPublic?: boolean;
  createdAt?: string;
};

