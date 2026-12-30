'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from '@/lib/router';
import { useLanguage } from '../context/LanguageContext';
import { TrainingState, training } from '../services/training';
import { TrainingIntro } from '../components/training/TrainingIntro';
import { TrainingDiscovery } from '../components/training/TrainingDiscovery';
import { TrainingChoose } from '../components/training/TrainingChoose';
import { TrainingPath } from '../components/training/TrainingPath';
import { TrainingDay } from '../components/training/TrainingDay';
import { card, muted, primaryBtn } from '../components/training/shared';

/**
 * Pathway training, the fully AI path:
 * start page and consent, talent questions, choosing a path and plan, one lesson a day with the
 * AI trainer (task and quiz), the user's own progress, sharing with a doctor, and the certificate.
 */
export const Training: React.FC = () => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const [searchParams, setSearchParams] = useSearchParams();
  const dayParam = Number(searchParams.get('day'));
  const openDay = Number.isInteger(dayParam) && dayParam > 0 ? dayParam : null;

  const [state, setState] = useState<TrainingState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 'questions' and 'choose' are shown on request; otherwise the screen follows the saved state.
  const [screen, setScreen] = useState<'auto' | 'questions' | 'choose'>('auto');

  const load = useCallback(async () => {
    setError(null);
    const res = await training.state();
    if (res.ok) setState(res.data);
    else setError(res.error);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const showDay = (day: number | null) => {
    setSearchParams(day ? { day: String(day) } : {}, { replace: false });
    window.scrollTo({ top: 0 });
  };

  const wrap = (children: React.ReactNode) => <div className="space-y-6 pb-12 max-w-3xl">{children}</div>;

  if (error && !state) {
    return wrap(
      <div className={`${card} space-y-3`}>
        <p className="text-sm font-semibold text-stone-800 dark:text-stone-200" role="alert">
          {/^Request failed/i.test(error)
            ? L('Training could not open right now. Please try again in a little while.', 'ট্রেনিং এখন খোলা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।')
            : error}
        </p>
        <button type="button" onClick={load} className={primaryBtn}>{L('Try again', 'আবার চেষ্টা করুন')}</button>
      </div>
    );
  }
  if (!state) return wrap(<p className={muted} role="status">{L('Loading...', 'লোড হচ্ছে...')}</p>);

  const enrollment = state.enrollment;

  if (!enrollment?.consented) {
    return wrap(
      <>
        <TrainingIntro
          isBn={isBn}
          busy={busy}
          onAgree={async () => {
            setBusy(true);
            const res = await training.consent();
            setBusy(false);
            if (res.ok) setState(res.data);
            else setError(res.error);
          }}
        />
        {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}
      </>
    );
  }

  const hasPath = Boolean(enrollment.trackKey);

  if (screen === 'questions' || (screen === 'auto' && !hasPath && !enrollment.suggestions)) {
    return wrap(
      <TrainingDiscovery
        onDone={(next) => {
          setState(next);
          setScreen('choose');
        }}
        onSkip={() => setScreen('choose')}
      />
    );
  }

  if (screen === 'choose' || !hasPath) {
    return wrap(
      <TrainingChoose
        state={state}
        onSaved={(next) => {
          setState(next);
          setScreen('auto');
          window.scrollTo({ top: 0 });
        }}
        onRetake={() => setScreen('questions')}
        onCancel={hasPath ? () => setScreen('auto') : undefined}
      />
    );
  }

  if (openDay) {
    return wrap(<TrainingDay key={openDay} day={openDay} aiReady={state.aiReady} onBack={() => showDay(null)} onState={setState} />);
  }

  return wrap(<TrainingPath state={state} onState={setState} onOpenDay={showDay} onChangePath={() => setScreen('choose')} />);
};
