import '../setupEnv';

import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { installMockFetch, jsonResponse, restoreMockFetch, strapiArticlesFixture } from '../helpers/mockFetch';

describe('articles.service', () => {
  after(() => {
    restoreMockFetch();
  });

  test('listArticlesService returns mock fallback when Strapi fails', async () => {
    installMockFetch(() => jsonResponse({ error: 'down' }, 500));
    const { listArticlesService } = await import('../../services/articles.service');
    const articles = await listArticlesService();
    assert.ok(articles.length > 0);
    assert.ok(articles[0]?.slug);
  });

  test('listArticlesService returns Strapi articles on success', async () => {
    installMockFetch((url) => {
      if (url.includes('/api/articles')) return jsonResponse(strapiArticlesFixture);
      return jsonResponse({}, 404);
    });
    const { listArticlesService } = await import('../../services/articles.service');
    const articles = await listArticlesService();
    assert.ok(articles.some((a) => a.slug === 'test-article'));
  });

  test('getArticleBySlugService throws 404 for unknown slug', async () => {
    installMockFetch(() => jsonResponse({ data: [] }));
    const { getArticleBySlugService } = await import('../../services/articles.service');
    await assert.rejects(
      () => getArticleBySlugService('missing-slug-xyz'),
      (err: HttpError) => err.statusCode === 404,
    );
  });

  test('getArticleBySlugService returns mock article by slug', async () => {
    installMockFetch(() => jsonResponse({ data: [] }));
    const { getArticleBySlugService } = await import('../../services/articles.service');
    const article = await getArticleBySlugService('kak-podgotovit-komandu-k-turniru');
    assert.equal(article.slug, 'kak-podgotovit-komandu-k-turniru');
  });
});
