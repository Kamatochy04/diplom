import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { listSportTypes, type SportType } from '@shared/api/sportTypesApi';
import { createTournament, type CreateTournamentRequest } from '@shared/api/tournamentsApi';
import { uploadTournamentPoster } from '@shared/api/uploadsApi';
import { formatDateTime } from '@shared/lib/dateTime';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { useToast } from '@shared/ui/ToastProvider';

const levelOptions: Array<{ value: CreateTournamentRequest['level']; label: string }> = [
  { value: 'amateur', label: 'Любительский' },
  { value: 'semi_pro', label: 'Полупрофессиональный' },
  { value: 'pro', label: 'Профессиональный' },
];

const steps = ['Основное', 'Дата', 'Детали'] as const;
const todayIso = new Date().toISOString().slice(0, 10);

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function monthLabel(date: Date) {
  return date.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
}

function buildCalendarDays(month: Date) {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (start.getDay() + 6) % 7;
  const firstCell = new Date(start);
  firstCell.setDate(start.getDate() - startOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(firstCell);
    day.setDate(firstCell.getDate() + index);
    return day;
  });
}

export function CreateTournamentPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [sports, setSports] = useState<SportType[]>([]);
  const [sportSlug, setSportSlug] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxTeams, setMaxTeams] = useState(8);
  const [level, setLevel] = useState<CreateTournamentRequest['level']>('amateur');
  const [location, setLocation] = useState('');
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [registrationDeadlineDate, setRegistrationDeadlineDate] = useState(todayIso);
  const [startsAtDate, setStartsAtDate] = useState(todayIso);
  const [startsAtTime, setStartsAtTime] = useState('12:00');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [loadingSports, setLoadingSports] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sportOptions = Array.isArray(sports) ? sports : [];
  const filteredSports = useMemo(
    () => sportOptions.filter((sport) => sport.isTeamSport),
    [sportOptions],
  );

  useEffect(() => {
    let mounted = true;
    listSportTypes()
      .then((data) => {
        if (mounted) setSports(Array.isArray(data) ? data : []);
      })
      .catch((err: unknown) => {
        if (mounted) setError(getApiErrorMessage(err, 'Не удалось загрузить виды спорта'));
      })
      .finally(() => {
        if (mounted) setLoadingSports(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setSportSlug(filteredSports[0]?.slug ?? '');
  }, [filteredSports]);

  useEffect(() => {
    if (!posterFile) {
      setPosterPreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(posterFile);
    setPosterPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [posterFile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!sportSlug) {
      setError('Выберите вид спорта');
      return;
    }
    if (!title.trim()) {
      setError('Укажите название турнира');
      setStep(0);
      return;
    }
    if (new Date(registrationDeadlineDate).getTime() > new Date(startsAtDate).getTime()) {
      setError('Дедлайн заявок не может быть позже даты старта');
      setStep(1);
      return;
    }
    setSubmitting(true);
    try {
      const registrationDeadline = new Date(`${registrationDeadlineDate}T23:59:00`);
      const startsAt = new Date(`${startsAtDate}T${startsAtTime}:00`);
      const posterUrl = posterFile ? await uploadTournamentPoster(posterFile) : null;
      const tournament = await createTournament({
        title,
        description,
        sportSlug,
        maxTeams,
        posterUrl,
        level,
        location,
        registrationDeadline: registrationDeadline.toISOString(),
        startsAt: startsAt.toISOString(),
      });
      showToast({ kind: 'success', message: 'Турнир создан. Афиша и данные сохранены.' });
      navigate(`/tournaments/${tournament.id}`);
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Не удалось создать турнир');
      setError(message);
      showToast({ kind: 'error', message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container py-8">
      <Link to="/tournaments" className="text-sm font-semibold text-sky-700 hover:text-sky-800">
        Назад к турнирам
      </Link>
      <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h1 className="text-3xl font-black text-slate-900">Создать турнир</h1>
        <p className="mt-2 text-sm text-slate-600">
          Турнир всегда командный. Виды спорта подтягиваются из Strapi, а организатор задаёт количество команд.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {steps.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                step === index ? 'border-sky-300 bg-sky-50 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <span className="block text-[11px] font-black uppercase tracking-wide">Шаг {index + 1}</span>
              <span className="mt-1 block text-sm font-black">{label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 grid gap-5">
          {step === 0 ? (
            <div className="grid gap-5">
              <label className="grid gap-1 text-sm font-semibold text-slate-700">
                Название
                <input value={title} onChange={(e) => setTitle(e.target.value)} required className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              </label>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Вид спорта
                  <select
                    value={sportSlug}
                    onChange={(e) => setSportSlug(e.target.value)}
                    disabled={loadingSports || filteredSports.length === 0}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    {filteredSports.map((sport) => (
                      <option key={sport.slug} value={sport.slug}>
                        {sport.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Количество команд
                  <input
                    type="number"
                    min={2}
                    max={128}
                    value={maxTeams}
                    onChange={(e) => setMaxTeams(Number(e.target.value))}
                    required
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </label>
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Назад
                  </button>
                  <h2 className="text-lg font-black capitalize text-slate-900">{monthLabel(calendarMonth)}</h2>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Вперёд
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-black uppercase text-slate-400">
                  {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
                    <div key={day} className="py-2">{day}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {buildCalendarDays(calendarMonth).map((day) => {
                    const value = isoDate(day);
                    const isCurrentMonth = day.getMonth() === calendarMonth.getMonth();
                    const selected = value === startsAtDate;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setStartsAtDate(value);
                          if (new Date(registrationDeadlineDate).getTime() > day.getTime()) setRegistrationDeadlineDate(value);
                        }}
                        className={`min-h-16 rounded-2xl border p-2 text-left transition ${
                          selected
                            ? 'border-sky-500 bg-sky-600 text-white shadow-lg shadow-sky-600/20'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-sky-200 hover:bg-sky-50'
                        } ${isCurrentMonth ? '' : 'opacity-40'}`}
                      >
                        <span className="text-sm font-black">{day.getDate()}</span>
                        {selected ? <span className="mt-2 block text-[10px] font-bold">Старт</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid content-start gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-black text-slate-900">Дата турнира</h2>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  День старта
                  <input type="date" value={startsAtDate} onChange={(e) => setStartsAtDate(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                </label>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Время старта
                  <input type="time" value={startsAtTime} onChange={(e) => setStartsAtTime(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                </label>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Дедлайн заявок
                  <input type="date" value={registrationDeadlineDate} onChange={(e) => setRegistrationDeadlineDate(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                </label>
                <p className="rounded-2xl bg-sky-50 p-3 text-xs font-semibold text-sky-800">
                  Выберите дату как в календаре: клик по дню назначает старт турнира.
                </p>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="grid gap-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">
                    Локация
                    <input value={location} onChange={(e) => setLocation(e.target.value)} required className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">
                    Уровень
                    <select value={level} onChange={(e) => setLevel(e.target.value as CreateTournamentRequest['level'])} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      {levelOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-1 text-sm font-semibold text-slate-700">
                  Афиша турнира
                  <input
                    id="tournament-poster"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setPosterFile(event.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                  <label
                    htmlFor="tournament-poster"
                    className="group relative flex min-h-64 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-sky-200 bg-sky-50/60 p-5 text-center transition hover:border-sky-400 hover:bg-sky-50"
                  >
                    {posterPreview ? (
                      <>
                        <img src={posterPreview} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        <span className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                        <span className="relative z-10 rounded-full bg-white/90 px-4 py-2 text-xs font-black uppercase tracking-wide text-slate-900 shadow-sm">
                          Нажмите, чтобы заменить афишу
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">+</span>
                        <span className="mt-4 text-lg font-black text-slate-900">Загрузить афишу</span>
                        <span className="mt-1 max-w-xs text-sm font-medium text-slate-500">
                          Кликните по области и выберите JPG, PNG или WebP. После выбора здесь появится превью.
                        </span>
                      </>
                    )}
                  </label>
                  {posterFile ? <span className="text-xs font-medium text-slate-500">Файл: {posterFile.name}</span> : null}
                </div>
                <label className="grid gap-1 text-sm font-semibold text-slate-700">
                  Описание
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                </label>
              </div>
              <aside className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="relative h-44 bg-slate-950">
                  {posterPreview ? <img src={posterPreview} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-xs font-black uppercase tracking-wide text-emerald-300">Предпросмотр</p>
                    <h2 className="mt-1 line-clamp-2 text-2xl font-black text-white">{title || 'Название турнира'}</h2>
                  </div>
                </div>
                <div className="grid gap-3 p-5 text-sm">
                  <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Старт</span>
                    <span className="font-bold text-slate-900">{formatDateTime(`${startsAtDate}T${startsAtTime}:00`)}</span>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Команд</span>
                    <span className="font-bold text-slate-900">до {maxTeams}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Место</span>
                    <span className="text-right font-bold text-slate-900">{location || 'Не указано'}</span>
                  </div>
                </div>
              </aside>
            </div>
          ) : null}

          {filteredSports.length === 0 ? <p className="text-sm text-amber-700">В Strapi нет активных командных видов спорта.</p> : null}
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Назад
            </button>
            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))}
                className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-700"
              >
                Далее
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !sportSlug}
                className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {submitting ? 'Создаём…' : 'Создать турнир'}
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
