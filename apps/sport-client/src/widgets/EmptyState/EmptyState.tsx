import { Link } from 'react-router-dom';

type Props = {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
};

export function EmptyState({ title, description, actionLabel, actionTo }: Props) {
  return (
    <div
      className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center"
      role="status"
      aria-label={title}
    >
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      {description ? <p className="mt-2 text-sm text-slate-600">{description}</p> : null}
      {actionLabel && actionTo ? (
        <Link
          to={actionTo}
          className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
