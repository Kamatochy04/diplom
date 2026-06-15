import { db as sharedDb } from '../../models/inMemoryDb';
import { createMemoryStore, type MemoryStore } from './memoryStore';

const originals = new Map<string, unknown>();

export function createTestStore(): MemoryStore {
  return createMemoryStore();
}

export function installMockDb(store: MemoryStore) {
  for (const key of Object.keys(store.db)) {
    if (!originals.has(key)) {
      originals.set(key, (sharedDb as Record<string, unknown>)[key]);
    }
    (sharedDb as Record<string, unknown>)[key] = (store.db as Record<string, unknown>)[key];
  }
}

export function restoreMockDb() {
  for (const [key, fn] of originals) {
    (sharedDb as Record<string, unknown>)[key] = fn;
  }
}

export async function loadWithMockDb<T>(fn: (store: MemoryStore) => Promise<T>): Promise<T> {
  const store = createTestStore();
  installMockDb(store);
  try {
    return await fn(store);
  } finally {
    restoreMockDb();
  }
}
