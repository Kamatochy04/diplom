import type { User } from '../models/user';
import { db } from '../models/inMemoryDb';
import { HttpError } from '../utils/httpError';
import { mapMysqlDuplicateToHttpError } from '../utils/mapMysqlError';
import { hashPassword } from '../utils/password';

function toPublicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizerVerified: user.organizerVerified,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    avatarUrl: user.avatarUrl ?? null,
    phone: user.phone ?? null,
    telegram: user.telegram ?? null,
    showContactsPublic: user.showContactsPublic ?? false,
  };
}

export async function registerService({
  userName,
  email,
  password,
  role,
}: {
  userName: string;
  email: string;
  password: string;
  role?: 'participant' | 'organizer';
}): Promise<{
  accessToken: string;
  refreshToken: string;
  token: string;
  user: ReturnType<typeof toPublicUser>;
}> {
  try {
    const user = await db.createUser({
      name: userName,
      email,
      passwordHash: hashPassword(password),
      role: role ?? 'participant',
    });
    const tokens = await db.createTokenForUser(user.id);
    return { ...tokens, token: tokens.accessToken, user: toPublicUser(user) };
  } catch (err: unknown) {
    const dup = mapMysqlDuplicateToHttpError(err);
    if (dup) throw dup;
    throw new HttpError(400, 'Не удалось зарегистрироваться. Проверьте данные и попробуйте снова.');
  }
}

export async function loginService({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  token: string;
  user: ReturnType<typeof toPublicUser>;
}> {
  const user = await db.findUserByEmail(email);
  if (!user) throw new HttpError(401, 'Invalid credentials');
  if (user.passwordHash !== hashPassword(password)) throw new HttpError(401, 'Invalid credentials');

  const tokens = await db.createTokenForUser(user.id);
  return { ...tokens, token: tokens.accessToken, user: toPublicUser(user) };
}

export async function refreshTokenService(refreshToken: string) {
  const userId = await db.getUserIdByRefreshToken(refreshToken);
  if (!userId) throw new HttpError(401, 'Сессия устарела. Войдите снова.');
  const user = await db.findUserById(userId);
  if (!user) throw new HttpError(401, 'Сессия устарела. Войдите снова.');
  await db.revokeRefreshToken(refreshToken);
  const tokens = await db.createTokenForUser(user.id);
  return { ...tokens, token: tokens.accessToken, user: toPublicUser(user) };
}

