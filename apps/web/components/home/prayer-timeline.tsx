'use client';

import {
  normalizeStatus,
  PRAYER_NAMES,
  type PrayerName,
  type PrayerSchedule,
  type SalahDayLog,
  type SalahStatus,
} from '@lamim/core';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { memo } from 'react';
import { useApp } from '@/components/app/app-provider';

const DOT: Record<SalahStatus, string> = {
  jamaat: 'bg-cerulean-strong border-cerulean-strong shadow-[0_0_16px_rgba(0,124,211,0.3)]',
  alone: 'bg-iris-strong border-iris-strong shadow-[0_0_16px_rgba(101,110,201,0.28)]',
  qaza: 'bg-violet-strong border-violet-strong',
  missed: 'bg-terracotta-strong border-terracotta-strong',
};

interface Props {
  log: SalahDayLog;
  schedule: PrayerSchedule | null;
  current: PrayerName | null;
  timeFormat: Intl.DateTimeFormat;
}

/** Five tappable dots; each opens the Salah tracker. */
export const PrayerTimeline = memo(function PrayerTimeline({
  log,
  schedule,
  current,
  timeFormat,
}: Props) {
  const { t } = useApp();
  const reduce = useReducedMotion();

  return (
    <motion.section
      aria-labelledby="timeline-heading"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.08, ease: [0.4, 0, 0.2, 1] }}
      className="grid gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <h2 id="timeline-heading" className="text-lead font-semibold text-fg">
        {t('home.timeline.title')}
      </h2>
      <ol className="relative grid grid-cols-5 gap-1">
        <span aria-hidden className="absolute inset-x-[10%] top-5 h-px bg-border" />
        {PRAYER_NAMES.map((p, idx) => {
          const status = normalizeStatus(log[p]);
          const time = schedule ? timeFormat.format(schedule[p]) : '';
          const isCurrent = current === p;
          return (
            <motion.li
              key={p}
              className="relative"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.1 + idx * 0.04, ease: [0.4, 0, 0.2, 1] }}
              {...(reduce ? {} : { whileHover: { y: -2 }, whileTap: { scale: 0.96 } })}
            >
              <Link
                href="/app/salah"
                aria-label={t('home.timeline.item', {
                  prayer: t(`prayer.${p}`),
                  time,
                  status: status ? t(`status.${status}`) : t('home.timeline.notLogged'),
                })}
                className="grid justify-items-center gap-1.5 rounded-lg py-1.5 transition-colors duration-200 hover:bg-surface-subtle"
              >
                <span className="relative grid place-items-center">
                  {isCurrent && !reduce ? (
                    <span
                      aria-hidden
                      className="animate-ping absolute inset-0 rounded-pill bg-cerulean/35"
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className={`relative grid size-10 place-items-center rounded-pill border-2 transition-all duration-200 ${
                      status ? DOT[status] : 'border-border bg-surface'
                    } ${isCurrent ? 'ring-2 ring-cerulean ring-offset-2 ring-offset-surface' : ''}`}
                  >
                    {status && status !== 'missed' ? (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                    ) : null}
                  </span>
                </span>
                <span aria-hidden className="text-caption font-medium text-fg">
                  {t(`prayer.${p}`)}
                </span>
                <span aria-hidden className="text-micro text-fg-muted tabular-nums">
                  {time}
                </span>
              </Link>
            </motion.li>
          );
        })}
      </ol>
    </motion.section>
  );
});
