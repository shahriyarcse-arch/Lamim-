'use client';

import { habitStats, scoreSalahDay } from '@lamim/core';
import { getDhikrCounts, getSalahDay, listHabits } from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AyahCard } from '@/components/home/ayah-card';
import { CelestialHorizon } from '@/components/home/celestial-horizon';
import { DailyPulse } from '@/components/home/daily-pulse';
import { PrayerTimeline } from '@/components/home/prayer-timeline';
import { LocationCard } from '@/components/salah/location-card';
import { NextPrayerCard } from '@/components/salah/next-prayer';
import { usePrayerSchedule } from '@/components/salah/use-prayer-schedule';
import { extractLastName } from '@/lib/onboarding';

export default function HomeDashboard() {
  const { db, profileId, profileName, settings, t, locale } = useApp();
  const reduce = useReducedMotion();
  const schedule = usePrayerSchedule();
  const today = schedule.clock.wakingDate;
  const lastName = useMemo(() => extractLastName(profileName), [profileName]);

  // Live snapshot across Salah, Dhikr, and Habits (no points or SHS).
  const snapshot = useLiveQuery(async () => {
    const [salah, dhikr, habits] = await Promise.all([
      getSalahDay(db, profileId, today),
      getDhikrCounts(db, profileId, today),
      listHabits(db, profileId),
    ]);
    return { salah, dhikr, habits };
  }, [db, profileId, today]);

  const salahScore = useMemo(() => scoreSalahDay(snapshot?.salah), [snapshot?.salah]);
  const dhikrTotal = useMemo(
    () =>
      snapshot?.dhikr
        ? Object.values(snapshot.dhikr).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0)
        : 0,
    [snapshot?.dhikr],
  );
  const bestStreakDays = useMemo(() => {
    if (!snapshot?.habits.length) return 0;
    const nowMs = schedule.clock.now;
    let best = 0;
    for (const { habit, events } of snapshot.habits) {
      try {
        const stats = habitStats(habit.startDate, events, nowMs);
        if (stats.current.days > best) best = stats.current.days;
      } catch {
        // Ignore malformed legacy timestamps
      }
    }
    return best;
  }, [snapshot?.habits, schedule.clock.now]);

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
          <CelestialHorizon
            date={today}
            hijriOffset={settings.hijriOffset}
            schedule={schedule.today}
            now={schedule.clock.now}
            timeFormat={timeFormat}
          />
        </div>
        <div className="grid content-start gap-6 lg:col-span-7">
          <PrayerTimeline
            log={snapshot?.salah ?? {}}
            schedule={schedule.today}
            current={schedule.current}
            timeFormat={timeFormat}
          />
          <DailyPulse
            prayed={salahScore.prayed}
            dhikrTotal={dhikrTotal}
            activeHabits={snapshot?.habits.length ?? 0}
            bestStreakDays={bestStreakDays}
          />
        </div>
      </div>

      <AyahCard date={today} />
    </div>
  );
}
