function resolveApiUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim();
  }
  return '/api';
}

export const env = {
  apiUrl: resolveApiUrl(),
};
