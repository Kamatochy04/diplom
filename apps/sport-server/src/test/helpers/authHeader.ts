import type { MemoryStore } from './memoryStore';

export async function authHeaderForUser(store: MemoryStore, userId: string) {
  const { accessToken } = await store.createTokenForUser(userId);
  return { Authorization: `Bearer ${accessToken}` };
}
