import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { register } from '@shared/api/authApi';
import { getApiErrorMessage } from '@shared/lib/getApiErrorMessage';
import { useAuthStore } from '@shared/state/authStore';
import { Input } from '@shared/ui/Input/Input';
import { Button } from '@shared/ui/Button/Button';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [role, setRole] = useState<'participant' | 'organizer'>('participant');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== password2) {
      setError('Пароли не совпадают');
      return;
    }
    setLoading(true);
    try {
      const res = await register({ userName, email, password, role });
      setAuth(res.token, res.user);
      navigate('/profile');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Не удалось зарегистрироваться'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="h-screen overflow-hidden bg-slate-950 lg:grid lg:grid-cols-[minmax(360px,1fr)_2fr]">
      <section className="flex h-screen items-center overflow-y-auto bg-white px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-3 text-slate-900">
            <span className="relative inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500 via-emerald-500 to-violet-600 text-sm font-black text-white shadow-lg shadow-sky-500/20">
              <span className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-white/25" />
              <span className="absolute -bottom-2 -left-2 h-6 w-6 rounded-full bg-slate-950/20" />
              SE
            </span>
            <span className="leading-tight">
              <span className="block text-base font-black tracking-tight">Sport Events</span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-600">Grodno</span>
            </span>
          </Link>

          <div className="mt-8">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-emerald-600">Новый аккаунт</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Регистрация</h1>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2">
              <button
                type="button"
                onClick={() => setRole('participant')}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  role === 'participant' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Участник
              </button>
              <button
                type="button"
                onClick={() => setRole('organizer')}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  role === 'organizer' ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Организатор
              </button>
            </div>
            <input type="hidden" name="role" value={role} />
            <Input label="UserName" value={userName} onChange={setUserName} placeholder="ivan_player" />
            <Input label="Email" value={email} onChange={setEmail} placeholder="ivan@mail.com" type="email" />
            <Input label="Пароль" value={password} onChange={setPassword} placeholder="******" type="password" />
            <Input
              label="Повторите пароль"
              value={password2}
              onChange={setPassword2}
              placeholder="******"
              type="password"
            />
            {error ? <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div> : null}
            <Button type="submit" disabled={loading}>
              {loading ? 'Регистрация...' : 'Зарегистрироваться'}
            </Button>
          </form>
          <div className="mt-5 text-sm text-slate-500">
            Уже есть аккаунт? <Link className="font-semibold text-sky-700 hover:text-sky-800" to="/login">Войти</Link>
          </div>
          <Link
            to="/"
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
          >
            На главную
          </Link>
        </div>
      </section>

      <section className="relative hidden h-screen overflow-hidden lg:block">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1800&q=80')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/60 to-emerald-950/45" />
        <div className="absolute right-16 top-10 h-44 w-44 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="absolute bottom-14 left-14 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-white/80 backdrop-blur">
            Join the game
          </div>
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-white text-lg font-black text-slate-950 shadow-2xl">SE</div>
            <h2 className="text-5xl font-black leading-tight tracking-tight">Создавайте команды, регистрируйтесь на турниры и управляйте играми.</h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75">Платформа объединяет игроков и организаторов: заявки, команды, матчи и результаты доступны из личного кабинета.</p>
          </div>
          <div className="grid max-w-xl grid-cols-3 gap-3 text-sm">
            {['Регистрация', 'Заявки', 'Результаты'].map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="text-2xl font-black">01</div>
                <div className="mt-1 font-bold text-white/85">{item}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

