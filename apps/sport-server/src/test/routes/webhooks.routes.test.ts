import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from '../helpers/withMockDb';
import { seedOrganizer } from '../helpers/testUsers';

describe('webhooks.routes', () => {
  const store = createTestStore();
  let app: import('express').Express;

  before(async () => {
    installMockDb(store);
    const { createApp } = await import('../../createApp');
    app = createApp();
  });

  after(() => {
    store.reset();
  });

  test('POST /webhooks/strapi/organizer-decision returns 401 without secret', async () => {
    await request(app)
      .post('/webhooks/strapi/organizer-decision')
      .send({ sportVerificationId: 'v1', approve: true })
      .expect(401);
  });

  test('POST /webhooks/strapi/organizer-decision returns 400 for invalid payload', async () => {
    await request(app)
      .post('/webhooks/strapi/organizer-decision')
      .set('x-webhook-secret', 'test-webhook-secret')
      .send({ sportVerificationId: 'v1' })
      .expect(400);
  });

  test('POST /webhooks/strapi/organizer-decision approves verification', async () => {
    const organizer = seedOrganizer(store, { verified: false });
    const verification = await store.db.createOrganizerVerification({
      userId: organizer.id,
      organizationName: 'Webhook Club',
      note: 'Please',
    });
    const res = await request(app)
      .post('/webhooks/strapi/organizer-decision')
      .set('x-webhook-secret', 'test-webhook-secret')
      .send({ sportVerificationId: verification.id, approve: true })
      .expect(200);
    assert.equal(res.body.ok, true);
    const user = await store.db.findUserById(organizer.id);
    assert.equal(user?.organizerVerified, true);
  });
});
