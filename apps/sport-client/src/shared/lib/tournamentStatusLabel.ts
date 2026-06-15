export function tournamentStatusLabel(status: string): string | null {
  switch (status) {
    case 'registration_open':
      return 'Регистрация открыта';
    case 'running':
      return 'Идёт';
    case 'finished':
      return 'Завершён';
    case 'published':
      return 'Опубликован';
    case 'seeded':
      return 'Состав зафиксирован';
    case 'cancelled':
      return 'Отменён';
    case 'draft':
      return null;
    default:
      return null;
  }
}

export function canOpenTournamentRegistration(status: string): boolean {
  return status === 'draft' || status === 'published';
}
