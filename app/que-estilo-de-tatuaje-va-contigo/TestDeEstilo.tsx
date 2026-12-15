'use client';

// The interactive part of /que-estilo-de-tatuaje-va-contigo, the Spanish
// (Mexico) style quiz. The questions and the scoring live in
// lib/styleQuizEs.js, which scores with the English quiz's own points; this
// file only asks one question at a time and, on the last answer, opens that
// result's own Spanish page (/que-estilo-de-tatuaje-va-contigo/<slug>), which
// is the page people share.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { QUESTIONS_ES, resultForEs, resultPathEs } from '@/lib/styleQuizEs';

export default function TestDeEstilo() {
  const router = useRouter();
  const [answers, setAnswers] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const step = Math.min(answers.length, QUESTIONS_ES.length - 1);
  const question = QUESTIONS_ES[step];

  function choose(optionId: string) {
    if (done) return;
    const next = [...answers.slice(0, step), optionId];
    setAnswers(next);
    if (next.length === QUESTIONS_ES.length) {
      setDone(true);
      router.push(resultPathEs(resultForEs(next)));
    }
  }

  function back() {
    if (done || answers.length === 0) return;
    setAnswers(answers.slice(0, -1));
  }

  const progress = Math.round(((done ? QUESTIONS_ES.length : answers.length) / QUESTIONS_ES.length) * 100);

  return (
    <div className="rounded-2xl border border-white/[0.1] bg-white/[0.03] p-5 sm:p-8" data-style-quiz="">
      <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.2em] text-white/45">
        <span>
          Pregunta {done ? QUESTIONS_ES.length : step + 1} de {QUESTIONS_ES.length}
        </span>
        {answers.length > 0 && !done ? (
          <button type="button" onClick={back} className="normal-case tracking-normal text-sm text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
            &larr; Atrás
          </button>
        ) : null}
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-white/[0.08] overflow-hidden" aria-hidden>
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${progress}%`, background: 'linear-gradient(135deg, #F48D17, #F12711)' }}
        />
      </div>

      {done ? (
        <p className="mt-8 font-display text-2xl sm:text-3xl font-black tracking-tight" aria-live="polite">
          Buscando tu estilo&hellip;
        </p>
      ) : (
        <fieldset className="mt-7" key={question.id}>
          <legend className="font-display text-2xl sm:text-3xl font-black tracking-tight leading-tight mb-5">
            {question.q}
          </legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {question.options.map(o => {
              const picked = answers[step] === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => choose(o.id)}
                  aria-pressed={picked}
                  className={`rounded-xl border px-4 py-3.5 text-left text-[15px] font-semibold transition-colors ${
                    picked
                      ? 'border-white bg-white/10 text-white'
                      : 'border-white/[0.12] bg-[#0c0c14] text-white/85 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}
