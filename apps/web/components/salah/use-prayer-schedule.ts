'use client';

import {
  getCurrentPrayer,
  getPrayerTimes,
  type PrayerName,
  type PrayerSchedule,
  type PrayerTimesInput,
} from '@lamim/core';
import { updateSettings } from '@lamim/db';
import { useEffect, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { useMinuteClock, type Clock } from './use-clock';

const DHAKA = { lat: 23.8103, lng: 90.4125 };

export interface PrayerScheduleState {
  clock: Clock;
  /** null until the user sets a location (outside Bangladesh zone). */
  input: PrayerTimesInput | null;
  /** True when using the Dhaka fallback instead of saved coordinates. */
  approximate: boolean;
  today: PrayerSchedule | null;
  current: PrayerName | null;
}

/**
 * Shared prayer-time inputs for Home and Salah. Schedules are memoized in core per
 * (date, lat, lng, method, asr), so this is cheap on every minute tick.
 */
export function usePrayerSchedule(): PrayerScheduleState {
  const { db, profileId, settings } = useApp();
  const clock = useMinuteClock();
  const deviceZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  // If location permission was already granted, auto-sync real-time GPS coordinates once.
  useEffect(() => {
    if (settings.lat !== null && settings.lng !== null) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation || !navigator.permissions)
      return;
    let cancelled = false;
    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (cancelled || perm.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!cancelled) {
              void updateSettings(db, profileId, {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
              }).catch(() => {});
            }
          },
          () => {},
          { maximumAge: 300_000, timeout: 8_000 },
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [db, profileId, settings.lat, settings.lng]);

  const coords =
    settings.lat !== null && settings.lng !== null
      ? { lat: settings.lat, lng: settings.lng, approximate: false }
      : deviceZone === 'Asia/Dhaka'
        ? { ...DHAKA, approximate: true }
        : null;

  const input = useMemo<PrayerTimesInput | null>(
    () =>
      coords
        ? {
            date: clock.calendarDate,
            lat: coords.lat,
            lng: coords.lng,
            method: settings.method,
            asr: settings.asr,
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- coords is derived from these primitives
    [coords?.lat, coords?.lng, clock.calendarDate, settings.method, settings.asr],
  );
  const today = input ? getPrayerTimes(input) : null;

  return {
    clock,
    input,
    approximate: Boolean(coords?.approximate),
    today,
    current: today ? getCurrentPrayer(today, clock.now) : null,
  };
}
