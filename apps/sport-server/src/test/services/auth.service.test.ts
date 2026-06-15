import '../setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { hashPassword } from '../../utils/password';
import { HttpError } from '../../utils/httpError';
import { createTestStore, installMockDb } from '../helpers/withMockDb';

describe('auth.service', () => {
  const store = createTestStore();

  before(() => {
    installMockDb(store);
  });

  after(() => {
    store.reset();
  });

  test('registerService creates user and returns tokens', async () => {
    const { registerService } = await import('../../services/auth.service');
    const result = await registerService({
      userName: 'New User',
      email: 'new@test.local',
      password: 'secret12',
      role: 'participant',
    });
    assert.equal(result.user.email, 'new@test.local');
    assert.ok(result.accessToken);
    assert.ok(result.refreshToken);
    assert.equal(result.token, result.accessToken);
  });

  test('registerService throws 409 on duplicate email', async () => {
    store.seedUser({
      name: 'Existing',
      email: 'dup@test.local',
      passwordHash: hashPassword('x'),
    });
    const { registerService } = await import('../../services/auth.service');
    await assert.rejects(
      () => registerService({ userName: 'Dup', email: 'dup@test.local', password: 'secret12' }),
      (err: HttpError) => err.statusCode === 409,
    );
  });

  test('loginService returns tokens for valid credentials', async () => {
    store.seedUser({
      name: 'Login User',
      email: 'login@test.local',
      passwordHash: hashPassword('secret12'),
    });
    const { loginService } = await import('../../services/auth.service');
    const result = await loginService({ email: 'login@test.local', password: 'secret12' });
    assert.equal(result.user.name, 'Login User');
    assert.ok(result.accessToken);
  });

  test('loginService throws 401 for invalid password', async () => {
    store.seedUser({
      name: 'Login User',
      email: 'badpass@test.local',
      passwordHash: hashPassword('secret12'),
    });
    const { loginService } = await import('../../services/auth.service');
    await assert.rejects(
      () => loginService({ email: 'badpass@test.local', password: 'wrongpass' }),
      (err: HttpError) => err.statusCode === 401,
    );
  });

  test('refreshTokenService rotates refresh token', async () => {
    const user = store.seedUser({
      name: 'Refresh',
      email: 'refresh@test.local',
      passwordHash: hashPassword('x'),
    });
    const { refreshToken } = await store.createTokenForUser(user.id);
    const { refreshTokenService } = await import('../../services/auth.service');
    const result = await refreshTokenService(refreshToken);
    assert.equal(result.user.id, user.id);
    assert.ok(result.refreshToken);
    assert.notEqual(result.refreshToken, refreshToken);
  });

  test('refreshTokenService throws 401 for invalid refresh token', async () => {
    const { refreshTokenService } = await import('../../services/auth.service');
    await assert.rejects(
      () => refreshTokenService('invalid-token'),
      (err: HttpError) => err.statusCode === 401,
    );
  });

  test('loginService throws 401 for unknown email', async () => {
    const { loginService } = await import('../../services/auth.service');
    await assert.rejects(
      () => loginService({ email: 'missing@test.local', password: 'secret12' }),
      (err: HttpError) => err.statusCode === 401,
    );
  });

  test('registerService creates organizer with organizerVerified true', async () => {
    const { registerService } = await import('../../services/auth.service');
    const result = await registerService({
      userName: 'Org',
      email: 'new-org@test.local',
      password: 'secret12',
      role: 'organizer',
    });
    assert.equal(result.user.role, 'organizer');
    assert.equal(result.user.organizerVerified, true);
  });
});
