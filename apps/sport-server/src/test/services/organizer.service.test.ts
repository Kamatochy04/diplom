import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { installMockFetch, jsonResponse, restoreMockFetch } from '../helpers/mockFetch';
import { seedOrganizer, seedParticipant } from '../helpers/testUsers';

describe('organizer.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
    restoreMockFetch();
  });

  test('submitOrganizerVerificationService requires organizer role', async () => {
    const participant = seedParticipant(store);
    const { submitOrganizerVerificationService } = await import('../../services/organizer.service');
    await assert.rejects(
      () =>
        submitOrganizerVerificationService({
          userId: participant.id,
          organizationName: 'Club',
          note: 'Please verify',
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('submitOrganizerVerificationService rejects already verified', async () => {
    const organizer = seedOrganizer(store, { verified: true });
    await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Club',
      note: 'Old',
    }).then((v) => store.db.updateOrganizerVerificationStatus({ verificationId: v.id, status: 'verified' }));
    const { submitOrganizerVerificationService } = await import('../../services/organizer.service');
    await assert.rejects(
      () =>
        submitOrganizerVerificationService({
          userId: organizer.id,
          organizationName: 'Club',
          note: 'Again',
        }),
      (err: HttpError) => err.statusCode === 400,
    );
  });

  test('submitOrganizerVerificationService rejects pending duplicate', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Club',
      note: 'Pending',
    });
    const { submitOrganizerVerificationService } = await import('../../services/organizer.service');
    await assert.rejects(
      () =>
        submitOrganizerVerificationService({
          userId: organizer.id,
          organizationName: 'Club',
          note: 'Dup',
        }),
      (err: HttpError) => err.statusCode === 409,
    );
  });

  test('submitOrganizerVerificationService rolls back on Strapi failure', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    installMockFetch(() => jsonResponse({ error: 'fail' }, 502));
    const { submitOrganizerVerificationService } = await import('../../services/organizer.service');
    await assert.rejects(
      () =>
        submitOrganizerVerificationService({
          userId: organizer.id,
          organizationName: 'Club',
          note: 'Sync fail',
        }),
      (err: HttpError) => err.statusCode === 502,
    );
    const latest = await store.db.getOrganizerVerificationByUserId(organizer.id);
    assert.equal(latest, null);
  });

  test('reviewOrganizerVerificationService approves and notifies', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    const verification = await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Club',
      note: 'Review me',
    });
    const { reviewOrganizerVerificationService } = await import('../../services/organizer.service');
    const next = await reviewOrganizerVerificationService({
      verificationId: verification.id,
      approve: true,
    });
    assert.equal(next.status, 'verified');
    const user = await store.db.findUserById(organizer.id);
    assert.equal(user?.organizerVerified, true);
    const notes = await store.db.listNotificationsByUser(organizer.id);
    assert.ok(notes.some((n) => n.title.includes('Верификация')));
  });

  test('reviewOrganizerVerificationService rejects and notifies', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    const verification = await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Club',
      note: 'Reject me',
    });
    const { reviewOrganizerVerificationService } = await import('../../services/organizer.service');
    const next = await reviewOrganizerVerificationService({
      verificationId: verification.id,
      approve: false,
      rejectionReason: 'Incomplete docs',
    });
    assert.equal(next.status, 'rejected');
    const user = await store.db.findUserById(organizer.id);
    assert.equal(user?.organizerVerified, false);
  });

  test('myOrganizerVerificationStatusService returns latest verification', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Club',
      note: 'Status check',
    });
    const { myOrganizerVerificationStatusService } = await import('../../services/organizer.service');
    const status = await myOrganizerVerificationStatusService(organizer.id);
    assert.equal(status?.status, 'submitted');
  });

  test('listOrganizerVerificationsService returns all verifications', async () => {
    const organizer = seedOrganizer(store, { verified: false, email: 'list-org@test.local' });
    await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'List Club',
      note: 'List',
    });
    const { listOrganizerVerificationsService } = await import('../../services/organizer.service');
    const list = await listOrganizerVerificationsService();
    assert.ok(list.some((v) => v.userId === organizer.id));
  });
});
