import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { getArticleBySlug, type Article } from '@shared/api/articlesApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';

function formatArticleDate(article: Article) {
  const raw = article.publishedAt ?? article.createdAt;
  return raw ? new Date(raw).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Без даты';
}

function contentBlocks(content: string) {
  return content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function ArticlePage() {
  const { slug } = useParams();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    getArticleBySlug(slug)
      .then((data) => {
        if (mounted) setArticle(data);
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Статья не найдена'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (!slug) return <Navigate to="/articles" replace />;

  if (loading) {
    return (
      <main className="container py-10">
        <p className="text-sm text-slate-500">Загрузка статьи...</p>
      </main>
    );
  }

  if (error || !article) {
    return (
      <main className="container py-10">
        <Link to="/articles" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
          Назад к статьям
        </Link>
        <p className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700">
          {error ?? 'Статья не найдена'}
        </p>
      </main>
    );
  }

  const blocks = contentBlocks(article.content);

  return (
    <main className="container py-8">
      <Link to="/articles" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
        Назад к статьям
      </Link>

      <article className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {article.imageUrl ? <img src={article.imageUrl} alt="" className="max-h-[520px] w-full object-cover" /> : null}
        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">{article.category}</span>
            <span>{formatArticleDate(article)}</span>
            <span>{article.readTime}</span>
          </div>

          <h1 className="mt-4 max-w-4xl text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
            {article.title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-600">{article.excerpt}</p>
          <p className="mt-4 text-sm font-semibold text-slate-500">Автор: {article.authorName}</p>

          <div className="mt-8 max-w-3xl space-y-5 text-base leading-8 text-slate-700">
            {blocks.length > 0 ? (
              blocks.map((block, index) => (
                <p key={`${article.id}-${index}`} className="whitespace-pre-line">
                  {block}
                </p>
              ))
            ) : (
              <p>Текст статьи пока не заполнен.</p>
            )}
          </div>
        </div>
      </article>
    </main>
  );
}
