import '../setupEnv';

import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';

import { installMockFetch, jsonResponse, restoreMockFetch, strapiSportTypesFixture } from '../helpers/mockFetch';

describe('strapiSports.service', () => {
  after(() => {
    restoreMockFetch();
  });

  test('listSportTypesService returns Strapi data when fetch succeeds', async () => {
    installMockFetch((url) => {
      if (url.includes('/api/sport-types')) return jsonResponse(strapiSportTypesFixture);
      return jsonResponse({}, 404);
    });
    const { listSportTypesService } = await import('../../services/strapiSports.service');
    const sports = await listSportTypesService();
    assert.ok(sports.some((s) => s.slug === 'football'));
    assert.ok(sports.some((s) => s.slug === 'tennis'));
  });

  test('listSportTypesService falls back when fetch fails', async () => {
    installMockFetch(() => jsonResponse({ error: 'down' }, 500));
    const { listSportTypesService } = await import('../../services/strapiSports.service');
    const sports = await listSportTypesService();
    assert.ok(sports.length >= 5);
    assert.ok(sports.some((s) => s.slug === 'football'));
  });

  test('getSportTypeBySlugService returns team sport', async () => {
    installMockFetch((url) => {
      if (url.includes('/api/sport-types')) return jsonResponse(strapiSportTypesFixture);
      return jsonResponse({}, 404);
    });
    const { getSportTypeBySlugService } = await import('../../services/strapiSports.service');
    const sport = await getSportTypeBySlugService('football');
    assert.ok(sport);
    assert.equal(sport?.isTeamSport, true);
  });

  test('getSportTypeBySlugService returns null for unknown slug', async () => {
    installMockFetch((url) => {
      if (url.includes('/api/sport-types')) return jsonResponse(strapiSportTypesFixture);
      return jsonResponse({}, 404);
    });
    const { getSportTypeBySlugService } = await import('../../services/strapiSports.service');
    const sport = await getSportTypeBySlugService('unknown-sport');
    assert.equal(sport, null);
  });

  test('isStrapiSportsEnabled returns true when STRAPI_URL is set', async () => {
    const { isStrapiSportsEnabled } = await import('../../services/strapiSports.service');
    assert.equal(isStrapiSportsEnabled(), true);
  });
});
