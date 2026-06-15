import '../setupEnv';

import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';

import { installMockFetch, jsonResponse, restoreMockFetch, strapiSiteSettingsFixture } from '../helpers/mockFetch';

describe('siteSettings.service', () => {
  after(() => {
    restoreMockFetch();
  });

  test('getSiteSettingsService returns fallback when Strapi fails', async () => {
    installMockFetch(() => jsonResponse({ error: 'down' }, 500));
    const { getSiteSettingsService } = await import('../../services/siteSettings.service');
    const settings = await getSiteSettingsService();
    assert.equal(settings.siteName, 'Sport Events');
    assert.ok(settings.socials.length > 0);
  });

  test('getSiteSettingsService normalizes Strapi socials and ticker', async () => {
    installMockFetch((url) => {
      if (url.includes('/api/site-setting')) return jsonResponse(strapiSiteSettingsFixture);
      return jsonResponse({}, 404);
    });
    const { getSiteSettingsService } = await import('../../services/siteSettings.service');
    const settings = await getSiteSettingsService();
    assert.equal(settings.siteName, 'Test Sport');
    assert.deepEqual(settings.tickerItems, ['Ticker 1']);
    assert.equal(settings.socials[0]?.label, 'TG');
  });
});
