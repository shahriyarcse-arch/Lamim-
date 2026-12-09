'use client';

import { scoreSalahDay, type DateStr, type SalahDayLog } from '@lamim/core';
import { CalendarDays, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

function cellClass(prayed: number, logged: number): string {
  if (logged === 0) return 'bg-surface-subtle/70 text-fg-muted';
  if (prayed === 0) return 'bg-terracotta/20 text-fg';
  if (prayed <= 2) return 'bg-cerulean/25 text-fg';
  if (prayed <= 4) return 'bg-cerulean/55 text-fg';
  return 'bg-cerulean-strong text-white';
}

interface Props {
  today: DateStr;
  selected: DateStr;
  days: ReadonlyMap<DateStr, SalahDayLog> | undefined;
  onSelect: (date: DateStr) => void;
}

const utcNoon = (d: DateStr) => Date.parse(`${d}T12:00:00Z`);

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export const SalahHeatmap = memo(function SalahHeatmap({ today, selected, days, onSelect }: Props) {
  const { t, locale } = useApp();
  const reduce = useReducedMotion();
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState<string>(currentMonth);

  const fmt = useMemo(
    () => ({
      monthTitle: new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }),
      day: new Intl.NumberFormat(locale),
      long: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }),
    }),
    [locale],
  );

  const { leadingBlanks, cells, weekdays } = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const firstUtc = new Date(Date.UTC(y!, m! - 1, 1));
    const daysInMonth = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
    const firstWeekday = firstUtc.getUTCDay(); // 0 = Sun

    // Sun..Sat headers using a known Sunday (2026-11-01)
    const wds = Array.from({ length: 7 }, (_, i) => fmt.weekday.format(Date.UTC(2026, 10, 1 + i)));

    const list = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const date = `${month}-${String(dayNum).padStart(2, '0')}` as DateStr;
      const score = scoreSalahDay(days?.get(date));
      const isFuture = date > today;
      return { date, dayNum, score, isFuture };
    });

    return { leadingBlanks: firstWeekday, cells: list, weekdays: wds };
  }, [month, days, today, fmt]);

  const canGoNext = month < currentMonth;

  return (
    <AnimatedCard labelledBy="heatmap-heading" delay={0.1} className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-cerulean/10 text-cerulean-text">
            <CalendarDays className="size-4" aria-hidden />
          </span>
          <h2 id="heatmap-heading" className="text-lead font-semibold text-fg">
            {fmt.monthTitle.format(utcNoon(`${month}-01`))}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            aria-label={t('salah.heatmap.prevMonth')}
            className="grid size-9 place-items-center rounded-pill border border-border bg-surface-subtle/60 text-fg transition-colors hover:bg-surface-subtle"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            aria-label={t('salah.heatmap.nextMonth')}
            className="grid size-9 place-items-center rounded-pill border border-border bg-surface-subtle/60 text-fg transition-colors hover:bg-surface-subtle disabled:opacity-35"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-lg grid-cols-7 gap-1.5 sm:gap-2">
        {weekdays.map((wd, i) => (
          <span key={i} aria-hidden className="text-center text-micro font-semibold text-fg-muted">
            {wd}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <span key={`blank-${i}`} aria-hidden />
        ))}
        {cells.map(({ date, dayNum, score, isFuture }) => {
          const label =
            score.logged === 0
              ? t('salah.heatmap.empty', { date: fmt.long.format(utcNoon(date)) })
              : t('salah.heatmap.cell', {
                  date: fmt.long.format(utcNoon(date)),
                  prayed: score.prayed,
                });
          const isSelected = date === selected;
          return (
            <motion.button
              key={date}
              type="button"
              disabled={isFuture}
              onClick={() => onSelect(date)}
              aria-label={label}
              aria-pressed={isSelected}
              {...(reduce || isFuture
                ? {}
                : { whileHover: { scale: 1.06 }, whileTap: { scale: 0.94 } })}
              className={`relative grid h-10 place-items-center rounded-xl text-caption font-semibold tabular-nums transition-colors disabled:opacity-30 sm:h-11 ${cellClass(
                score.prayed,
                score.logged,
              )} ${isSelected ? 'outline-2 outline-offset-2 outline-focus' : ''} ${
                date === today ? 'ring-2 ring-cerulean-strong/70' : ''
              }`}
            >
              {date === today && !reduce ? (
                <motion.span
                  aria-hidden
                  animate={{ scale: [1, 1.16, 1], opacity: [0.65, 0.12, 0.65] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-cerulean-strong"
                />
              ) : null}
              {fmt.day.format(dayNum)}
              {score.isPerfectOnTime ? (
                <Star
                  className="absolute -top-1 -right-1 size-3.5 fill-cerulean-strong text-cerulean-strong"
                  aria-hidden
                />
              ) : null}
            </motion.button>
          );
        })}
      </div>

      <div aria-hidden className="flex items-center justify-end gap-1.5 text-micro text-fg-muted">
        <span>{t('salah.heatmap.less')}</span>
        <span className="size-3 rounded-sm bg-surface-subtle" />
        <span className="size-3 rounded-sm bg-cerulean/25" />
        <span className="size-3 rounded-sm bg-cerulean/55" />
        <span className="size-3 rounded-sm bg-cerulean-strong" />
        <span>{t('salah.heatmap.more')}</span>
      </div>
    </AnimatedCard>
  );
});
