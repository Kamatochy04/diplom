import { env } from '../config/env';
import { logger } from '../logging/logger';
import { HttpError } from '../utils/httpError';

export type ArticleDto = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  readTime: string;
  authorName: string;
  imageUrl: string | null;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type ArticleInput = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  readTime: string;
  authorName: string;
  imageUrl?: string | null;
  isFeatured: boolean;
};

const mockArticles: ArticleDto[] = [
  {
    id: 'mock-football-prep',
    title: 'Как подготовить команду к городскому турниру',
    slug: 'kak-podgotovit-komandu-k-turniru',
    excerpt: 'Чек-лист для капитана: состав, роли, тренировки и коммуникация перед первой игрой.',
    content:
      'Начните с понятного состава и распределения ролей. Капитан должен заранее знать, кто отвечает за защиту, быстрый выход из обороны и стандарты.\n\nЗа неделю до турнира проведите хотя бы одну общую тренировку. Важно не только проверить форму, но и договориться о простых командных правилах.\n\nВ день игры держите связь в одном чате, приезжайте заранее и проверьте экипировку.',
    category: 'Команды',
    readTime: '4 мин',
    authorName: 'Редакция Sport Events',
    imageUrl: 'https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=1400&q=80',
    isFeatured: true,
    publishedAt: new Date(Date.now() - 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 86_400_000).toISOString(),
  },
  {
    id: 'mock-basket-3x3',
    title: 'Почему формат 3x3 набирает популярность',
    slug: 'format-3x3-basketball',
    excerpt: 'Меньше пауз, больше скорости и понятный формат для зрителей.',
    content:
      'Баскетбол 3x3 хорошо подходит для городских турниров: матч короткий, площадка компактная, а зрителю легко следить за счётом.\n\nОрганизаторам проще составлять расписание, потому что игры идут быстрее и требуют меньше судейской бригады.\n\nДля игроков это шанс чаще касаться мяча и быстрее принимать решения.',
    category: 'Баскетбол',
    readTime: '3 мин',
    authorName: 'Редакция Sport Events',
    imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1400&q=80',
    isFeatured: true,
    publishedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  },
  {
    id: 'mock-volley',
    title: 'Волейбольный турнир: что важно в заявке',
    slug: 'voleibolnyi-turnir-zayavka',
    excerpt: 'Какие данные о команде помогают организатору быстрее принять заявку.',
    content:
      'Хорошая заявка экономит время организатора. Укажите название команды, капитана, примерный уровень и контакт для быстрой связи.\n\nЕсли у команды есть логотип, добавьте его сразу. Так карточка команды будет выглядеть аккуратно на странице турнира.\n\nНе забывайте следить за уведомлениями: решение по заявке приходит в личный кабинет.',
    category: 'Волейбол',
    readTime: '5 мин',
    authorName: 'Редакция Sport Events',
    imageUrl: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=1400&q=80',
    isFeatured: false,
    publishedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
  },
  {
    id: 'mock-organizer',
    title: 'Организатору: как вести результаты матчей',
    slug: 'kak-vesti-rezultaty-matchey',
    excerpt: 'После игры внесите счёт, чтобы участники и зрители сразу увидели итог.',
    content:
      'Результаты турнира важны для доверия участников. Вносите счёт сразу после финального свистка, пока данные свежие.\n\nЕсли матч закончился ничьей, не выбирайте победителя вручную. Система покажет, что победитель не назначен.\n\nРегулярно проверяйте страницу live-турниров: она помогает увидеть, как расписание выглядит для зрителей.',
    category: 'Организаторам',
    readTime: '4 мин',
    authorName: 'Редакция Sport Events',
    imageUrl: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1400&q=80',
    isFeatured: false,
    publishedAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
  },
];

type StrapiMediaFormat = {
  url?: unknown;
};

type StrapiMedia = {
  url?: unknown;
  formats?: Record<string, StrapiMediaFormat>;
};

type StrapiArticle = {
  id?: number | string;
  documentId?: string;
  attributes?: Record<string, unknown>;
  title?: unknown;
  slug?: unknown;
  excerpt?: unknown;
  content?: unknown;
  category?: unknown;
  readTime?: unknown;
  authorName?: unknown;
  imageUrl?: unknown;
  cover?: unknown;
  isFeatured?: unknown;
  publishedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

function field(item: StrapiArticle, key: string): unknown {
  return item.attributes?.[key] ?? (item as Record<string, unknown>)[key];
}

function stringField(item: StrapiArticle, key: string, fallback = ''): string {
  const value = field(item, key);
  return typeof value === 'string' ? value : fallback;
}

function boolField(item: StrapiArticle, key: string): boolean {
  return field(item, key) === true;
}

function dateField(item: StrapiArticle, key: string): string | null {
  const value = field(item, key);
  return typeof value === 'string' ? value : null;
}

function absolutizeStrapiUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = env.strapiUrl.replace(/\/+$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${base}${path}`;
}

function unwrapMedia(raw: unknown): StrapiMedia | null {
  if (!raw || typeof raw !== 'object') return null;
  const media = raw as { data?: unknown; attributes?: unknown };
  if (media.data) return unwrapMedia(media.data);
  if (media.attributes && typeof media.attributes === 'object') return media.attributes as StrapiMedia;
  return raw as StrapiMedia;
}

function mediaUrl(item: StrapiArticle): string | null {
  const direct = stringField(item, 'imageUrl');
  if (direct) return direct;
  const media = unwrapMedia(field(item, 'cover'));
  const rawUrl =
    media?.formats?.large?.url ??
    media?.formats?.medium?.url ??
    media?.formats?.small?.url ??
    media?.url;
  return typeof rawUrl === 'string' ? absolutizeStrapiUrl(rawUrl) : null;
}

function normalizeArticle(item: StrapiArticle): ArticleDto | null {
  const title = stringField(item, 'title');
  const slug = stringField(item, 'slug');
  const excerpt = stringField(item, 'excerpt');
  const content = stringField(item, 'content');
  if (!title || !slug) return null;

  return {
    id: String(item.documentId ?? item.id ?? slug),
    title,
    slug,
    excerpt,
    content,
    category: stringField(item, 'category', 'Новости'),
    readTime: stringField(item, 'readTime', '5 мин'),
    authorName: stringField(item, 'authorName', 'Редакция Sport Events'),
    imageUrl: mediaUrl(item),
    isFeatured: boolField(item, 'isFeatured'),
    publishedAt: dateField(item, 'publishedAt'),
    createdAt: dateField(item, 'createdAt'),
    updatedAt: dateField(item, 'updatedAt'),
  };
}

function strapiHeaders() {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.strapiApiToken?.trim()) {
    headers.Authorization = `Bearer ${env.strapiApiToken}`;
  }
  return headers;
}

async function fetchStrapiArticles(params: URLSearchParams): Promise<ArticleDto[]> {
  if (!env.strapiUrl) {
    return mockArticles;
  }

  const base = env.strapiUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/articles?${params.toString()}`, {
    headers: strapiHeaders(),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn({ status: res.status, text: text.slice(0, 1000) }, 'Strapi: не удалось загрузить статьи');
    throw new HttpError(502, 'Не удалось загрузить статьи из Strapi');
  }

  const body = (await res.json()) as { data?: StrapiArticle[] };
  return (body.data ?? []).map(normalizeArticle).filter((item): item is ArticleDto => Boolean(item));
}

export async function listArticlesService(): Promise<ArticleDto[]> {
  const params = new URLSearchParams({
    'sort[0]': 'publishedAt:desc',
    'pagination[pageSize]': '100',
    'populate[cover]': 'true',
  });
  try {
    const articles = await fetchStrapiArticles(params);
    return articles.length > 0 ? articles : mockArticles;
  } catch (err) {
    logger.warn({ err }, 'Strapi: используем моковые статьи');
    return mockArticles;
  }
}

export async function getArticleBySlugService(slug: string): Promise<ArticleDto> {
  const params = new URLSearchParams({
    'filters[slug][$eq]': slug,
    'pagination[pageSize]': '1',
    'populate[cover]': 'true',
  });
  const [article] = await fetchStrapiArticles(params);
  const fallback = mockArticles.find((item) => item.slug === slug);
  if (!article && fallback) return fallback;
  if (!article) throw new HttpError(404, 'Статья не найдена');
  return article;
}

function assertStrapiWriteEnabled() {
  if (!env.strapiUrl || !env.strapiApiToken) {
    throw new HttpError(400, 'Для изменения статей задайте STRAPI_URL и STRAPI_API_TOKEN');
  }
}

function articlePayload(input: ArticleInput) {
  return {
    data: {
      title: input.title,
      slug: input.slug,
      excerpt: input.excerpt,
      content: input.content,
      category: input.category,
      readTime: input.readTime,
      authorName: input.authorName,
      imageUrl: input.imageUrl || null,
      isFeatured: input.isFeatured,
      publishedAt: new Date().toISOString(),
    },
  };
}

export async function createArticleService(input: ArticleInput): Promise<ArticleDto> {
  assertStrapiWriteEnabled();
  const base = env.strapiUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/articles`, {
    method: 'POST',
    headers: strapiHeaders(),
    body: JSON.stringify(articlePayload(input)),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn({ status: res.status, text: text.slice(0, 1000) }, 'Strapi: не удалось создать статью');
    throw new HttpError(502, 'Не удалось создать статью в Strapi');
  }
  const body = (await res.json()) as { data?: StrapiArticle };
  const article = body.data ? normalizeArticle(body.data) : null;
  if (!article) throw new HttpError(502, 'Strapi вернул некорректную статью');
  return article;
}

export async function updateArticleService(slug: string, input: ArticleInput): Promise<ArticleDto> {
  assertStrapiWriteEnabled();
  const [current] = await fetchStrapiArticles(
    new URLSearchParams({
      'filters[slug][$eq]': slug,
      'pagination[pageSize]': '1',
      'populate[cover]': 'true',
    }),
  );
  if (!current) throw new HttpError(404, 'Статья не найдена в Strapi');

  const base = env.strapiUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/articles/${current.id}`, {
    method: 'PUT',
    headers: strapiHeaders(),
    body: JSON.stringify(articlePayload(input)),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn({ status: res.status, text: text.slice(0, 1000) }, 'Strapi: не удалось обновить статью');
    throw new HttpError(502, 'Не удалось обновить статью в Strapi');
  }
  const body = (await res.json()) as { data?: StrapiArticle };
  const article = body.data ? normalizeArticle(body.data) : null;
  if (!article) throw new HttpError(502, 'Strapi вернул некорректную статью');
  return article;
}
