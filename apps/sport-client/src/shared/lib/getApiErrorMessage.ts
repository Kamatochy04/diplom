import axios from 'axios';

type ApiErrBody = {
  message?: unknown;
  error?: unknown;
  errors?: unknown;
};

function nonEmptyString(v: unknown): string | null {
  if (typeof v === 'string') {
    const t = v.trim();
    return t.length ? t : null;
  }
  return null;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiErrBody | undefined;
    const fromMessage = nonEmptyString(data?.message);
    if (fromMessage) return fromMessage;
    const fromError = nonEmptyString(data?.error);
    if (fromError) return fromError;
    if (Array.isArray(data?.errors)) {
      for (const item of data.errors) {
        const s = nonEmptyString(item);
        if (s) return s;
      }
    }
    if (err.code === 'ECONNABORTED') {
      return 'Превышено время ожидания. Проверьте соединение и попробуйте снова.';
    }
    if (!err.response) {
      return (
        'Не удалось связаться с API приложения (запрос не дошёл до бэкенда). ' +
        'В Railway задайте для frontend переменную VITE_API_URL с публичным URL сервиса Sport API. ' +
        'Локально VITE_API_URL можно оставить пустым — тогда запросы идут через прокси Vite.'
      );
    }
    const status = err.response.status;
    if (status === 413) return 'Файл слишком большой.';
    if (status === 429) return 'Слишком много запросов. Подождите немного и попробуйте снова.';
    if (status >= 500) return 'Сервис временно недоступен. Попробуйте позже.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
