'use client';

import { TOTAL_DAILY_PRAYERS, type SalahDayScore, type SalahStreaks } from '@lamim/core';
import { Award, Flame } from 'lucide-react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard, ProgressRing } from '@/components/ui/animated-card';

export function DaySummary({ score, streaks }: { score: SalahDayScore; streaks: SalahStreaks }) {
  const { t, locale } = useApp();
  const nf = new Intl.NumberFormat(locale);

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <AnimatedCard className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div className="grid gap-1">
          <p className="text-caption font-medium text-fg-muted">{t('home.timeline.title')}</p>
          <p className="text-h2 font-bold text-fg tabular-nums">
            {nf.format(score.prayed)}
            <span className="text-body font-medium text-fg-muted">
              {' '}
              / {nf.format(TOTAL_DAILY_PRAYERS)}
            </span>
          </p>
          <p className="text-micro font-medium text-fg-muted">
            {score.isPerfectOnTime
              ? t('salah.perfectOnTime')
              : score.isPerfect
                ? t('salah.perfect')
                : t('salah.prayed')}
          </p>
        </div>
        <ProgressRing progress={score.prayed / TOTAL_DAILY_PRAYERS} size={56} stroke={5.5}>
          <span className="text-micro font-bold text-fg tabular-nums">
            {nf.format(Math.round((score.prayed / TOTAL_DAILY_PRAYERS) * 100))}%
          </span>
        </ProgressRing>
      </AnimatedCard>

      <AnimatedCard delay={0.04} className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div className="grid gap-1">
          <p className="text-caption font-medium text-fg-muted">{t('salah.streak.perfect')}</p>
          <p className="text-h2 font-bold text-fg tabular-nums">
            {nf.format(streaks.perfect)}{' '}
            <span className="text-body font-medium text-fg-muted">{t('salah.days')}</span>
          </p>
        </div>
        <span className="grid size-11 place-items-center rounded-xl bg-cerulean/10 text-cerulean-text">
          <Award className="size-5" aria-hidden />
        </span>
      </AnimatedCard>

      <AnimatedCard delay={0.08} className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div className="grid gap-1">
          <p className="text-caption font-medium text-fg-muted">{t('salah.streak.consistency')}</p>
          <p className="text-h2 font-bold text-fg tabular-nums">
            {nf.format(streaks.consistency)}{' '}
            <span className="text-body font-medium text-fg-muted">{t('salah.days')}</span>
          </p>
        </div>
        <span className="grid size-11 place-items-center rounded-xl bg-violet/10 text-violet-text">
          <Flame className="size-5" aria-hidden />
        </span>
      </AnimatedCard>
    </section>
  );
}
