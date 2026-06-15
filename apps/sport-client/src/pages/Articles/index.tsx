import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { listArticles, type Article } from '@shared/api/articlesApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';

const PAGE_SIZE = 4;

function formatArticleDate(article: Article) {
  const raw = article.publishedAt ?? article.createdAt;
  return raw ? new Date(raw).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Без даты';
}

export function ArticlesPage() {
  const [page, setPage] = useState(1);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageCount = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
  const visibleArticles = useMemo(
    () => articles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [articles, page],
  );

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    listArticles()
      .then((data) => {
        if (mounted) setArticles(data);
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Не удалось загрузить статьи'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="container py-8">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-700">Статьи</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Полезные материалы для игроков и организаторов
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Материалы из Strapi для игроков, капитанов команд и организаторов.
          </p>
        </div>
      </section>

      {loading ? <p className="mt-6 text-sm font-semibold text-slate-500">Загрузка статей...</p> : null}
      {error ? <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      {!loading && !error && articles.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
          Статей пока нет. Добавьте публикации в Strapi.
        </p>
      ) : null}

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {visibleArticles.map((article) => (
          <article key={article.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {article.imageUrl ? <img src={article.imageUrl} alt="" className="h-52 w-full object-cover" /> : null}
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-sky-800">{article.category}</span>
                <span>{formatArticleDate(article)}</span>
                <span className="text-slate-300">/</span>
                <span>{article.readTime}</span>
              </div>
              <h2 className="mt-3 text-xl font-black tracking-tight text-slate-900">{article.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
              <Link
                to={`/articles/${article.slug}`}
                className="mt-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-800"
              >
                Читать статью
              </Link>
            </div>
          </article>
        ))}
      </section>

      <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Пагинация статей">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
        >
          Назад
        </button>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setPage(item)}
            className={`h-10 w-10 rounded-xl text-sm font-black ${
              item === page ? 'bg-sky-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          disabled={page === pageCount}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
        >
          Вперёд
        </button>
      </nav>
    </main>
  );
}
