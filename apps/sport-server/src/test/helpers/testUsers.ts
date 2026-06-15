import { hashPassword } from '../../utils/password';
import type { MemoryStore } from './memoryStore';

export const TEST_PASSWORD = 'password123';

export function seedParticipant(store: MemoryStore, overrides?: { id?: string; email?: string; name?: string }) {
  return store.seedUser({
    id: overrides?.id,
    name: overrides?.name ?? 'Participant',
    email: overrides?.email ?? 'participant@test.local',
    passwordHash: hashPassword(TEST_PASSWORD),
    role: 'participant',
    organizerVerified: false,
  });
}

export function seedOrganizer(store: MemoryStore, overrides?: { id?: string; email?: string; name?: string; verified?: boolean }) {
  return store.seedUser({
    id: overrides?.id,
    name: overrides?.name ?? 'Organizer',
    email: overrides?.email ?? 'organizer@test.local',
    passwordHash: hashPassword(TEST_PASSWORD),
    role: 'organizer',
    organizerVerified: overrides?.verified ?? true,
  });
}

export function seedAdmin(store: MemoryStore) {
  return store.seedUser({
    name: 'Admin',
    email: 'admin@test.local',
    passwordHash: hashPassword(TEST_PASSWORD),
    role: 'admin',
    organizerVerified: true,
  });
}
