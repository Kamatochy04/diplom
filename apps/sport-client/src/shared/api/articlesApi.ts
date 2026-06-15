import { apiClient } from '@shared/api/apiClient';
import { asArray } from '@shared/lib/asArray';

export type Article = {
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

export async function listArticles(): Promise<Article[]> {
  const res = await apiClient.get<unknown>('/articles');
  return asArray<Article>(res.data);
}

export async function getArticleBySlug(slug: string): Promise<Article> {
  const res = await apiClient.get<Article>(`/articles/${slug}`);
  return res.data;
}

