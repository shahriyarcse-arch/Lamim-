'use client';

import {
  HIJRI_MONTH_KEYS,
  toHijri,
  type DateStr,
  type HijriMonthKey,
  type PrayerSchedule,
} from '@lamim/core';
import { Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

const HIJRI_MONTH_LABELS: Record<HijriMonthKey, { en: string; bn: string }> = {
  muharram: { en: 'Muharram', bn: 'মুহাররম' },
  safar: { en: 'Safar', bn: 'সফর' },
  rabi_al_awwal: { en: 'Rabi al-Awwal', bn: 'রবিউল আউয়াল' },
  rabi_al_thani: { en: 'Rabi al-Thani', bn: 'রবিউস সানি' },
  jumada_al_awwal: { en: 'Jumada al-Awwal', bn: 'জুমাদাল উলা' },
  jumada_al_thani: { en: 'Jumada al-Thani', bn: 'জুমাদাস সানি' },
  rajab: { en: 'Rajab', bn: 'রজব' },
  shaban: { en: "Sha'ban", bn: 'শাবান' },
  ramadan: { en: 'Ramadan', bn: 'রমজান' },
  shawwal: { en: 'Shawwal', bn: 'শাওয়াল' },
  dhu_al_qidah: { en: "Dhu al-Qi'dah", bn: 'জিলকদ' },
  dhu_al_hijjah: { en: 'Dhu al-Hijjah', bn: 'জিলহজ' },
};

interface Props {
  date: DateStr;
  hijriOffset: number;
  schedule: PrayerSchedule | null;
  now: number;
  timeFormat: Intl.DateTimeFormat;
}

/**
 * Independent animated celestial rhythm & Hijri calendar card.
 * Plots real-time sun/moon position across the horizon arc from Sunrise to Maghrib.
 */
export const CelestialHorizon = memo(function CelestialHorizon({
  date,
  hijriOffset,
  schedule,
  now,
  timeFormat,
}: Props) {
  const { t, lang, locale } = useApp();
  const reduce = useReducedMotion();
  const nf = useMemo(() => new Intl.NumberFormat(locale, { useGrouping: false }), [locale]);

  const hijri = useMemo(() => toHijri(date, hijriOffset), [date, hijriOffset]);
  const monthKey = HIJRI_MONTH_KEYS[hijri.month - 1] ?? 'muharram';
  const monthLabel = HIJRI_MONTH_LABELS[monthKey][lang];
  const hijriText = `${nf.format(hijri.day)} ${monthLabel} ${nf.format(hijri.year)}`;

  const { isDaylight, ratio } = useMemo(() => {
    if (!schedule) return { isDaylight: true, ratio: 0.5 };
    const { sunrise, maghrib } = schedule;
    if (now >= sunrise && now <= maghrib) {
      const span = Math.max(1, maghrib - sunrise);
      return { isDaylight: true, ratio: (now - sunrise) / span };
    }
    const dayMs = 86_400_000;
    const nightStart = now > maghrib ? maghrib : maghrib - dayMs;
    const nextSunrise = now > maghrib ? sunrise + dayMs : sunrise;
    const nightSpan = Math.max(1, nextSunrise - nightStart);
    return {
      isDaylight: false,
      ratio: Math.max(0, Math.min(1, (now - nightStart) / nightSpan)),
    };
  }, [schedule, now]);

  // Quadratic Bezier point along M 20 100 Q 140 12 260 100
  const orb = useMemo(() => {
    const u = Math.max(0.03, Math.min(0.97, ratio));
    const x = (1 - u) * (1 - u) * 20 + 2 * (1 - u) * u * 140 + u * u * 260;
    const y = (1 - u) * (1 - u) * 100 + 2 * (1 - u) * u * 12 + u * u * 100;
    return { x, y };
  }, [ratio]);

  return (
    <AnimatedCard labelledBy="horizon-heading" delay={0.05} className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="horizon-heading" className="text-lead font-semibold text-fg">
            {t('home.horizon.title')}
          </h2>
          <p className="text-caption font-semibold text-violet-text">{hijriText}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-micro font-semibold ${
            isDaylight ? 'bg-terracotta/15 text-terracotta-text' : 'bg-iris/15 text-iris-text'
          }`}
        >
          {isDaylight ? (
            <Sun className="size-3.5" aria-hidden />
          ) : (
            <Moon className="size-3.5" aria-hidden />
          )}
          {t(isDaylight ? 'home.horizon.daylight' : 'home.horizon.night')}
        </span>
      </div>

      {/* Animated Horizon Arc */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-surface-subtle/50 px-3 pt-4 pb-3">
        <svg viewBox="0 0 280 116" className="w-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id="horizon-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--color-terracotta)" />
              <stop offset="50%" stopColor="var(--color-violet)" />
              <stop offset="100%" stopColor="var(--color-cerulean)" />
            </linearGradient>
          </defs>

          {/* Horizon baseline */}
          <line
            x1="12"
            y1="100"
            x2="268"
            y2="100"
            stroke="var(--color-border)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Sky track */}
          <path
            d="M 20 100 Q 140 12 260 100"
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Progress arc */}
          <motion.path
            d="M 20 100 Q 140 12 260 100"
            fill="none"
            stroke="url(#horizon-arc-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: Math.max(0.05, ratio) }}
            transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
          />

          {/* Soft glow behind celestial body */}
          <motion.circle
            cx={orb.x}
            cy={orb.y}
            r="14"
            fill={isDaylight ? 'var(--color-terracotta)' : 'var(--color-cerulean)'}
            opacity="0.22"
            {...(reduce
              ? {}
              : {
                  animate: { r: [12, 16, 12], opacity: [0.18, 0.32, 0.18] },
                  transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
                })}
          />

          {/* Sun / Moon marker */}
          <motion.circle
            cx={orb.x}
            cy={orb.y}
            r="6.5"
            fill={isDaylight ? 'var(--color-terracotta-strong)' : 'var(--color-cerulean-strong)'}
            stroke="var(--color-surface)"
            strokeWidth="2.5"
            initial={reduce ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          />
        </svg>

        <div className="mt-1 flex items-center justify-between text-micro text-fg-muted tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Sunrise className="size-3.5 text-terracotta-text" aria-hidden />
            {t('home.horizon.sunrise')}: {schedule ? timeFormat.format(schedule.sunrise) : '--:--'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Sunset className="size-3.5 text-iris-text" aria-hidden />
            {t('home.horizon.maghrib')}: {schedule ? timeFormat.format(schedule.maghrib) : '--:--'}
          </span>
        </div>
      </div>
    </AnimatedCard>
  );
});
