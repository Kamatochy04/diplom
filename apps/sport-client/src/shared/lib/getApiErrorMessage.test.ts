import axios, { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';

import { getApiErrorMessage } from './getApiErrorMessage';

function axiosError(response?: AxiosError['response'], code?: string) {
  const error = new AxiosError('Request failed', code);
  error.response = response;
  return error;
}

describe('getApiErrorMessage', () => {
  it('prefers response message from API payload', () => {
    const error = axiosError({
      data: { message: 'Неверный пароль' },
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: axios.AxiosHeaders.from({}) },
    });

    expect(getApiErrorMessage(error, 'fallback')).toBe('Неверный пароль');
  });

  it('returns a friendly timeout message', () => {
    expect(getApiErrorMessage(axiosError(undefined, 'ECONNABORTED'), 'fallback')).toBe(
      'Превышено время ожидания. Проверьте соединение и попробуйте снова.',
    );
  });

  it('returns a network guidance message when there is no response', () => {
    expect(getApiErrorMessage(axiosError(), 'fallback')).toContain('Не удалось связаться с API приложения');
  });

  it('falls back to regular Error message', () => {
    expect(getApiErrorMessage(new Error('Unexpected'), 'fallback')).toBe('Unexpected');
  });
});
