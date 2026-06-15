import { resolveMediaUrl } from '@shared/lib/mediaUrl';

const gradients = [
  'from-sky-500 via-cyan-400 to-emerald-400',
  'from-violet-500 via-fuchsia-500 to-rose-400',
  'from-amber-400 via-orange-500 to-rose-500',
  'from-emerald-500 via-teal-500 to-sky-500',
  'from-indigo-500 via-sky-500 to-cyan-300',
  'from-lime-400 via-emerald-500 to-teal-600',
  'from-pink-500 via-rose-500 to-orange-400',
  'from-slate-700 via-indigo-600 to-sky-500',
];

function hashValue(value: string) {
  return Array.from(value).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const second = parts.length > 1 ? parts[1]?.[0] : '';
  return `${first}${second}`.toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  seed,
  className = 'h-10 w-10 text-sm',
}: {
  name: string;
  avatarUrl?: string | null;
  seed?: string | null;
  className?: string;
}) {
  const shape = 'rounded-2xl';

  if (avatarUrl) {
    return (
      <img
        src={resolveMediaUrl(avatarUrl) ?? ''}
        alt=""
        className={`${className} ${shape} object-cover ring-1 ring-white/70`}
        loading="lazy"
      />
    );
  }

  const gradient = gradients[hashValue(seed || name) % gradients.length];

  return (
    <span
      className={`${className} ${shape} inline-flex items-center justify-center bg-gradient-to-br ${gradient} font-black text-white shadow-sm shadow-slate-900/10`}
    >
      {initials(name)}
    </span>
  );
}
