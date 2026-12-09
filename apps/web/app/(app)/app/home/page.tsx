'use client';

import { calculateShs } from '@lamim/core';
import { getShsInput } from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AyahCard } from '@/components/home/ayah-card';
import { PrayerTimeline } from '@/components/home/prayer-timeline';
import { SpiritOrb } from '@/components/home/spirit-orb';
import { LocationCard } from '@/components/salah/location-card';
import { NextPrayerCard } from '@/components/salah/next-prayer';
import { usePrayerSchedule } from '@/components/salah/use-prayer-schedule';
import { extractLastName } from '@/lib/onboarding';

export default function HomeDashboard() {
  const { db, profileId, profileName, t, locale } = useApp();
  const reduce = useReducedMotion();
  const schedule = usePrayerSchedule();
  const today = schedule.clock.wakingDate;
  const lastName = useMemo(() => extractLastName(profileName), [profileName]);

  // One live read across modules; re-runs whenever Salah, Dhikr or habits change.
  const shsInput = useLiveQuery(() => getShsInput(db, profileId, today), [db, profileId, today]);

  const shs = useMemo(() => (shsInput ? calculateShs(shsInput) : null), [shsInput]);
  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  );
  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(schedule.clock.now),
    [locale, schedule.clock.now],
  );

  return (
    <div className="grid gap-6">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="flex flex-wrap items-baseline justify-between gap-2"
      >
        <h1 className="text-h1 font-bold text-fg">
          {t('home.title')}
          {lastName ? (
            <>
              , <span className="bg-celestial bg-clip-text text-transparent">{lastName}</span>
            </>
          ) : null}
        </h1>
        <p className="text-caption font-medium text-fg-muted">{dateLabel}</p>
      </motion.header>

      {schedule.input ? (
        <NextPrayerCard input={schedule.input} timeFormat={timeFormat} />
      ) : (
        <LocationCard approximate={false} />
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          {shs ? (
            <SpiritOrb shs={shs} />
          ) : (
            <div className="min-h-80 animate-pulse rounded-2xl bg-surface-subtle" aria-busy />
          )}
        </div>
        <div className="grid content-start gap-6 lg:col-span-7">
          <PrayerTimeline
            log={shsInput?.salah ?? {}}
            schedule={schedule.today}
            current={schedule.current}
            timeFormat={timeFormat}
          />
          <AyahCard date={today} />
        </div>
      </div>
    </div>
  );
}
