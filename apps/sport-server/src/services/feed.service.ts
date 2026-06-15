import { db } from '../models/inMemoryDb';

export async function getUpcomingFeedService({
  sport,
  from,
  to,
  location,
}: {
  sport?: string;
  from?: string;
  to?: string;
  location?: string;
}) {
  const fromTs = from ? Date.parse(from) : Date.now() - 1;
  const toTs = to ? Date.parse(to) : Date.now() + 1000 * 60 * 60 * 24 * 30;
  const matches = await db.listMatches();
  return matches
    .filter((m) => ['published', 'registration_open', 'full'].includes(m.status))
    .filter((m) => Date.parse(m.date) >= fromTs && Date.parse(m.date) <= toTs)
    .filter((m) => (sport ? m.sport.toLowerCase() === sport.toLowerCase() : true))
    .filter((m) => (location ? m.location.toLowerCase().includes(location.toLowerCase()) : true))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}

