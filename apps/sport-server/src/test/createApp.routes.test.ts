import './setupEnv';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';

import { createTestStore, installMockDb } from './helpers/withMockDb';
import {
  installMockFetch,
  jsonResponse,
  restoreMockFetch,
  strapiArticlesFixture,
  strapiSiteSettingsFixture,
  strapiSportTypesFixture,
} from './helpers/mockFetch';

describe('createApp public routes', () => {
  const store = createTestStore();
  let app: import('express').Express;

  before(async () => {
    installMockDb(store);
    installMockFetch((url) => {
      if (url.includes('/api/sport-types')) return jsonResponse(strapiSportTypesFixture);
      if (url.includes('/api/articles')) return jsonResponse(strapiArticlesFixture);
      if (url.includes('/api/site-setting')) return jsonResponse(strapiSiteSettingsFixture);
      return jsonResponse({}, 404);
    });
    const { createApp } = await import('../createApp');
    app = createApp();
  });

  after(() => {
    store.reset();
    restoreMockFetch();
  });

  test('GET /health returns ok', async () => {
    const res = await request(app).get('/health').expect(200);
    assert.equal(res.body.status, 'ok');
  });

  test('GET /sport-types returns sport types', async () => {
    const res = await request(app).get('/sport-types').expect(200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.some((s: { slug: string }) => s.slug === 'football'));
  });

  test('GET /articles returns articles', async () => {
    const res = await request(app).get('/articles').expect(200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length > 0);
  });

  test('GET /site-settings returns settings', async () => {
    const res = await request(app).get('/site-settings').expect(200);
    assert.equal(res.body.siteName, 'Test Sport');
    assert.ok(Array.isArray(res.body.socials));
  });

  test('GET /articles/:slug returns article', async () => {
    const res = await request(app).get('/articles/test-article').expect(200);
    assert.equal(res.body.slug, 'test-article');
  });
});
