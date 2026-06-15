import '../setupEnv';

import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';

import { installMockFetch, jsonResponse, restoreMockFetch } from '../helpers/mockFetch';
import { StrapiOrganizerSyncError } from '../../services/strapiSync.service';

describe('strapiSync.service', () => {
  after(() => {
    restoreMockFetch();
  });

  test('isStrapiOrganizerSyncEnabled returns true when env is set', async () => {
    const { isStrapiOrganizerSyncEnabled } = await import('../../services/strapiSync.service');
    assert.equal(isStrapiOrganizerSyncEnabled(), true);
  });

  test('pushOrganizerVerificationToStrapi succeeds on 200', async () => {
    installMockFetch(() => jsonResponse({ data: { id: 1 } }, 201));
    const { pushOrganizerVerificationToStrapi } = await import('../../services/strapiSync.service');
    await pushOrganizerVerificationToStrapi(
      {
        id: 'ver-1',
        userId: 'user-1',
        organizationName: 'Club',
        note: 'Note',
        status: 'submitted',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { email: 'org@test.local', name: 'Org' },
    );
  });

  test('pushOrganizerVerificationToStrapi throws StrapiOrganizerSyncError on failure', async () => {
    installMockFetch(() => jsonResponse({ error: 'bad' }, 502));
    const { pushOrganizerVerificationToStrapi } = await import('../../services/strapiSync.service');
    await assert.rejects(
      () =>
        pushOrganizerVerificationToStrapi(
          {
            id: 'ver-2',
            userId: 'user-2',
            organizationName: 'Club',
            note: 'Note',
            status: 'submitted',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          { email: 'org2@test.local', name: 'Org2' },
        ),
      (err: StrapiOrganizerSyncError) => err instanceof StrapiOrganizerSyncError,
    );
  });
});
