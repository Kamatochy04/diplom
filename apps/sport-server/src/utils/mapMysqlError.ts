import { HttpError } from './httpError';

export function mapMysqlDuplicateToHttpError(err: unknown): HttpError | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as { code?: string; errno?: number; sqlMessage?: string; message?: string };
  if (e.code !== 'ER_DUP_ENTRY' && e.errno !== 1062) return null;

  const raw = (e.sqlMessage ?? e.message ?? '').toLowerCase();
  if (raw.includes('users.email') || raw.includes('`users`.`email`') || (raw.includes('email') && raw.includes('users'))) {
    return new HttpError(
      409,
      'Пользователь с таким email уже зарегистрирован. Войдите в аккаунт или укажите другой адрес.',
    );
  }
  return new HttpError(409, 'Такая запись уже существует. Измените данные и попробуйте снова.');
}
