'use client';

import { CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { memo, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { ProgressRing, StatTile } from '@/components/ui/animated-card';

interface Props {
  prayed: number;
  dhikrTotal: number;
  activeHabits: number;
  bestStreakDays: number;
}

/**
 * Three independent animated module snapshot tiles (Salah, Dhikr, Habits)
 * with zero point/gamification clutter.
 */
export const DailyPulse = memo(function DailyPulse({
  prayed,
  dhikrTotal,
  activeHabits,
  bestStreakDays,
}: Props) {
  const { t, locale } = useApp();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile
        href="/app/salah"
        label={t('home.pulse.salah')}
        value={`${nf.format(prayed)} / ${nf.format(5)}`}
        subtitle={t('salah.prayed')}
        delay={0.1}
        accentClass="bg-cerulean/10 text-cerulean-text"
        icon={
          <ProgressRing progress={prayed / 5} size={28} stroke={3.5}>
            <CheckCircle2 className="size-3.5 text-cerulean-text" aria-hidden />
          </ProgressRing>
        }
      />
      <StatTile
        href="/app/dhikr"
        label={t('home.pulse.dhikr')}
        value={nf.format(dhikrTotal)}
        subtitle={t('home.pulse.tapToCount')}
        delay={0.14}
        accentClass="bg-iris/10 text-iris-text"
        icon={<Sparkles className="size-4.5" aria-hidden />}
      />
      <StatTile
        href="/app/habits"
        label={t('home.pulse.habits')}
        value={`${nf.format(bestStreakDays)} ${t('habits.days')}`}
        subtitle={t('home.pulse.active', { count: activeHabits })}
        delay={0.18}
        accentClass="bg-violet/10 text-violet-text"
        icon={<ShieldCheck className="size-4.5" aria-hidden />}
      />
    </div>
  );
});
