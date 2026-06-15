import { useEffect, useState } from 'react';

const testimonials = [
  {
    author: 'Антон, футбол',
    text: 'Очень удобно: увидел свободное время, нажал Join и через пару часов уже был на поле.',
  },
  {
    author: 'Мария, волейбол',
    text: 'Нашла постоянную команду через пару встреч. Нравится скорость и простота.',
  },
  {
    author: 'Илья, баскетбол',
    text: 'Классно, что видно количество участников и можно выбрать локацию рядом.',
  },
];

export function TestimonialsCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((v) => (v + 1) % testimonials.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Отзывы участников</h2>
          <p className="text-sm text-slate-500">Что говорят игроки о встречах в приложении.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {testimonials.map((t, idx) => (
          <article
            key={t.author}
            className={`rounded-xl border border-slate-200 p-3 transition ${idx === active ? 'bg-sky-50 opacity-100' : 'bg-slate-50 opacity-75'}`}
          >
            <p className="text-sm text-slate-700">"{t.text}"</p>
            <span className="mt-2 inline-block text-xs text-slate-500">{t.author}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

