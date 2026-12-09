'use client';

import {
  createCountdownTicker,
  formatCountdown,
  getNextPrayer,
  type Countdown,
  type PrayerTimesInput,
} from '@lamim/core';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useEffect, useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { localizeDigits } from '@/lib/i18n';

interface Props {
  input: PrayerTimesInput;
  timeFormat: Intl.DateTimeFormat;
}

/** Isolated so the per-second countdown only re-renders this card. */
export const NextPrayerCard = memo(function NextPrayerCard({ input, timeFormat }: Props) {
  const { t, lang } = useApp();
  const reduce = useReducedMotion();
  const [generation, setGeneration] = useState(0);
  // Recomputed when the input changes, target is reached, or tab becomes visible.
  const next = useMemo(() => getNextPrayer(input, Date.now()), [input, generation]);
  const [remaining, setRemaining] = useState<Countdown | null>(null);

  useEffect(() => {
    const ticker = createCountdownTicker({
      target: next.at,
      onTick: setRemaining,
      onComplete: () => setGeneration((g) => g + 1),
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible') setGeneration((g) => g + 1);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      ticker.stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [next.at]);

  return (
    <motion.section
      aria-labelledby="next-prayer-heading"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="bg-dawn relative overflow-hidden rounded-2xl p-px shadow-raised"
    >
      <div className="relative grid gap-3 rounded-2xl bg-surface/95 p-6 backdrop-blur-sm sm:p-7">
        <div className="flex items-center gap-2">
          <span aria-hidden className="relative flex size-2">
            <span className="animate-ping absolute inset-0 rounded-full bg-cerulean opacity-75" />
            <span className="relative size-2 rounded-full bg-cerulean-strong" />
          </span>
          <h2
            id="next-prayer-heading"
            className="text-caption font-semibold tracking-wide text-fg-muted uppercase"
          >
            {t('salah.next')}
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-h2 font-bold text-fg">
            {t(`prayer.${next.name}`)}{' '}
            <span className="text-lead font-medium text-fg-muted">
              {timeFormat.format(next.at)}
              {next.isTomorrow ? ` · ${t('salah.tomorrow')}` : ''}
            </span>
          </p>
          <p
            className="rounded-pill border border-cerulean/25 bg-cerulean/10 px-4 py-1.5 text-h3 font-bold text-cerulean-text tabular-nums"
            aria-live="off"
          >
            <span className="sr-only">{t('salah.in')} </span>
            {remaining ? localizeDigits(formatCountdown(remaining), lang) : '--:--:--'}
          </p>
        </div>
      </div>
    </motion.section>
  );
});
