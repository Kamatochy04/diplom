import type { User } from '@entities/user/model/types';

export function canCreateEvents(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === 'organizer';
}
