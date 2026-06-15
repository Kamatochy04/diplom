type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response>;

let originalFetch: typeof globalThis.fetch | undefined;
let handler: FetchHandler | null = null;

export function installMockFetch(fn: FetchHandler) {
  if (!originalFetch) originalFetch = globalThis.fetch;
  handler = fn;
  globalThis.fetch = ((url: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
    if (!handler) throw new Error('mock fetch handler not set');
    return handler(urlStr, init);
  }) as typeof fetch;
}

export function restoreMockFetch() {
  if (originalFetch) globalThis.fetch = originalFetch;
  handler = null;
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const strapiSportTypesFixture = {
  data: [
    { id: 1, documentId: 'football', name: 'Футбол', slug: 'football', isTeamSport: true, isActive: true },
    { id: 2, documentId: 'tennis', name: 'Теннис', slug: 'tennis', isTeamSport: false, isActive: true },
  ],
};

export const strapiArticlesFixture = {
  data: [
    {
      id: 1,
      documentId: 'article-1',
      title: 'Test Article',
      slug: 'test-article',
      excerpt: 'Excerpt',
      content: 'Content body',
      category: 'News',
      readTime: '3 мин',
      authorName: 'Author',
      isFeatured: true,
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};

export const strapiSiteSettingsFixture = {
  data: {
    id: 1,
    documentId: 'site-1',
    siteName: 'Test Sport',
    siteTagline: 'Test City',
    logoAbbreviation: 'TS',
    aboutText: 'About',
    city: 'Grodno',
    country: 'BY',
    phone: '+375',
    email: 'test@test.local',
    schedule: '9-18',
    partnerEmail: 'partner@test.local',
    partnerHint: 'hint',
    responseTime: '24h',
    copyrightText: 'copy',
    footerNote: 'note',
    tickerItems: [{ text: 'Ticker 1' }],
    footerBadges: [{ text: 'Badge 1' }],
    socials: [{ label: 'TG', href: 'https://t.me/test', iconUrl: 'https://icon.test/tg.png' }],
  },
};
