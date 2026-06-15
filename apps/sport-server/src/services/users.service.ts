import { HttpError } from '../utils/httpError';
import { db } from '../models/inMemoryDb';
import type { User } from '../models/user';

export type MeUserDto = {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  organizerVerified: boolean;
  createdAt: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  telegram?: string | null;
  showContactsPublic: boolean;
};

export type PublicUserSnippet = {
  id: string;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  telegram?: string | null;
};

function toMeDto(user: User): MeUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizerVerified: user.organizerVerified,
    createdAt: user.createdAt,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    avatarUrl: user.avatarUrl ?? null,
    phone: user.phone ?? null,
    telegram: user.telegram ?? null,
    showContactsPublic: user.showContactsPublic ?? false,
  };
}

export function toPublicUserSnippet(user: User, includeContacts: boolean): PublicUserSnippet {
  const base: PublicUserSnippet = {
    id: user.id,
    name: user.name,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    avatarUrl: user.avatarUrl ?? null,
  };
  if (includeContacts && user.showContactsPublic) {
    base.phone = user.phone ?? null;
    base.telegram = user.telegram ?? null;
  }
  return base;
}

export async function getMeService(userId: string): Promise<MeUserDto> {
  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  return toMeDto(user);
}

export async function updateMeService(
  userId: string,
  patch: Partial<{
    name: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
    phone: string | null;
    telegram: string | null;
    showContactsPublic: boolean;
  }>,
): Promise<MeUserDto> {
  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  const updated = await db.updateUser(userId, {
    name: patch.name ?? user.name,
    firstName: patch.firstName !== undefined ? patch.firstName : user.firstName,
    lastName: patch.lastName !== undefined ? patch.lastName : user.lastName,
    avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : user.avatarUrl,
    phone: patch.phone !== undefined ? patch.phone : user.phone,
    telegram: patch.telegram !== undefined ? patch.telegram : user.telegram,
    showContactsPublic: patch.showContactsPublic ?? user.showContactsPublic,
  });
  return toMeDto(updated);
}

export type ParticipationHistoryItemDto = {
  type: 'tournament' | 'match';
  id: string;
  title: string;
  mode: 'solo' | 'team' | null;
  date: string;
  location: string | null;
};

export type UserPublicParticipationDto = {
  profile: PublicUserSnippet;
  history: {
    items: ParticipationHistoryItemDto[];
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  tournaments: { id: string; title: string; mode: 'solo' | 'team' }[];
  matches: { id: string; title: string; mode: 'solo' | 'team' }[];
};

export async function getUserParticipationPublicService(
  userId: string,
  opts?: { historyLimit?: number; historyOffset?: number },
): Promise<UserPublicParticipationDto> {
  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(404, 'Пользователь не найден');

  const limit = Math.min(Math.max(opts?.historyLimit ?? 25, 1), 100);
  const offset = Math.max(opts?.historyOffset ?? 0, 0);

  const [rows, total] = await Promise.all([
    db.listUserParticipationHistory(userId, limit, offset),
    db.countUserParticipationHistory(userId),
  ]);

  const items: ParticipationHistoryItemDto[] = rows.map((row) => ({
    type: row.kind,
    id: row.entity_id,
    title: row.title,
    mode: row.reg_mode === 'solo' || row.reg_mode === 'team' ? row.reg_mode : null,
    date: row.sort_date,
    location: row.location,
  }));

  const tournaments = items
    .filter((i) => i.type === 'tournament' && i.mode)
    .map((i) => ({ id: i.id, title: i.title, mode: i.mode as 'solo' | 'team' }));

  const matches = items
    .filter((i) => i.type === 'match' && i.mode)
    .map((i) => ({ id: i.id, title: i.title, mode: i.mode as 'solo' | 'team' }));

  return {
    profile: toPublicUserSnippet(user, true),
    history: {
      items,
      total,
      limit,
      offset,
      hasMore: offset + items.length < total,
    },
    tournaments,
    matches,
  };
}
