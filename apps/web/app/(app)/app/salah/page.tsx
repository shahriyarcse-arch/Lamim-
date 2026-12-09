'use client';

import {
  addDays,
  getPrayerTimes,
  PRAYER_NAMES,
  type DateStr,
  type PrayerName,
  type SalahDayLog,
  type SalahStatus,
} from '@lamim/core';
import {
  getSalahDayDetails,
  getSalahRange,
  setSalahStatus,
  updateSalahDayDetails,
  type SalahDayDetailsPatch,
} from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { SalahHeatmap } from '@/components/salah/heatmap';
import { LocationCard } from '@/components/salah/location-card';
import { NaflCard, type NaflStatus } from '@/components/salah/nafl-card';
import { PrayerRow, type ExtraPrayerItem } from '@/components/salah/prayer-row';
import { usePrayerSchedule } from '@/components/salah/use-prayer-schedule';
import { ProgressRing } from '@/components/ui/animated-card';

const LOOKBACK_DAYS = 730;
const utcNoon = (d: DateStr) => Date.parse(`${d}T12:00:00Z`);
const EMPTY_DAY: SalahDayLog = {};

export default function SalahPage() {
  const { db, profileId, settings, t, locale } = useApp();
  const reduce = useReducedMotion();
  const schedule = usePrayerSchedule();
  const { clock, input: scheduleInput } = schedule;
  const today = clock.wakingDate;
  const [picked, setPicked] = useState<DateStr | null>(null);
  const selected = picked && picked <= today ? picked : today;
  const [saveError, setSaveError] = useState(false);

  // One indexed range read feeds the calendar grid and the selected day; re-runs on every write.
  const days = useLiveQuery(
    () => getSalahRange(db, profileId, addDays(today, -LOOKBACK_DAYS), today),
    [db, profileId, today],
  );
  const details = useLiveQuery(
    () => getSalahDayDetails(db, profileId, selected),
    [db, profileId, selected],
  );

  const selectedSchedule = useMemo(
    () => (scheduleInput ? getPrayerTimes({ ...scheduleInput, date: selected }) : null),
    [scheduleInput, selected],
  );
  const currentPrayer = selected === today ? schedule.current : null;
  const isFriday = useMemo(() => new Date(utcNoon(selected)).getUTCDay() === 5, [selected]);

  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  );
  const dateFormat = useMemo(
    () => ({
      gregorian: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }),
      hijri: new Intl.DateTimeFormat(`${locale}-u-ca-islamic-civil`, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    }),
    [locale],
  );

  const dayLog = useMemo(() => days?.get(selected) ?? EMPTY_DAY, [days, selected]);

  const onChange = useCallback(
    (prayer: PrayerName, status: SalahStatus | null) => {
      setSaveError(false);
      setSalahStatus(db, { profileId, date: selected, prayer, status }).catch((error: unknown) => {
        console.error(
          JSON.stringify({ event: 'salah.save.failed', prayer, message: String(error) }),
        );
        setSaveError(true);
      });
    },
    [db, profileId, selected],
  );

  const patchDetails = useCallback(
    (patch: SalahDayDetailsPatch) => {
      setSaveError(false);
      updateSalahDayDetails(db, { profileId, date: selected, patch }).catch((error: unknown) => {
        console.error(JSON.stringify({ event: 'salah.details.failed', message: String(error) }));
        setSaveError(true);
      });
    },
    [db, profileId, selected],
  );

  const sunnah = details?.sunnah ?? {};
  const extrasFor = (prayer: PrayerName): ExtraPrayerItem[] => {
    switch (prayer) {
      case 'fajr':
        return [
          {
            key: 'fajr_before',
            labelKey: 'salah.sunnah.fajrBefore',
            checked: Boolean(sunnah.fajr_before),
            onToggle: (v) => patchDetails({ sunnahKey: 'fajr_before', sunnahValue: v }),
          },
        ];
      case 'dhuhr':
        return [
          {
            key: 'dhuhr_before',
            labelKey: 'salah.sunnah.dhuhrBefore',
            checked: Boolean(sunnah.dhuhr_before),
            onToggle: (v) => patchDetails({ sunnahKey: 'dhuhr_before', sunnahValue: v }),
          },
          {
            key: 'dhuhr_after',
            labelKey: 'salah.sunnah.dhuhrAfter',
            checked: Boolean(sunnah.dhuhr_after),
            onToggle: (v) => patchDetails({ sunnahKey: 'dhuhr_after', sunnahValue: v }),
          },
          ...(isFriday
            ? [
                {
                  key: 'jummah',
                  labelKey: 'salah.sunnah.jummah' as const,
                  checked: Boolean(details?.jummah),
                  onToggle: (v: boolean) => patchDetails({ jummah: v }),
                },
              ]
            : []),
        ];
      case 'asr':
        return [
          {
            key: 'asr_before',
            labelKey: 'salah.sunnah.asrBefore',
            checked: Boolean(sunnah.asr_before),
            onToggle: (v) => patchDetails({ sunnahKey: 'asr_before', sunnahValue: v }),
          },
        ];
      case 'maghrib':
        return [
          {
            key: 'maghrib_after',
            labelKey: 'salah.sunnah.maghribAfter',
            checked: Boolean(sunnah.maghrib_after),
            onToggle: (v) => patchDetails({ sunnahKey: 'maghrib_after', sunnahValue: v }),
          },
        ];
      case 'isha':
        return [
          {
            key: 'isha_after',
            labelKey: 'salah.sunnah.ishaAfter',
            checked: Boolean(sunnah.isha_after),
            onToggle: (v) => patchDetails({ sunnahKey: 'isha_after', sunnahValue: v }),
          },
          {
            key: 'witr',
            labelKey: 'salah.sunnah.witr',
            checked: Boolean(details?.witr),
            onToggle: (v) => patchDetails({ witr: v }),
          },
        ];
    }
  };

  return (
    <div className="grid gap-6">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-2"
      >
        <div className="grid gap-1">
          <h1 className="text-h1 font-bold text-fg">{t('salah.title')}</h1>
          <p className="text-body text-fg-muted">
            {selected === today ? `${t('salah.today')} · ` : ''}
            {dateFormat.gregorian.format(utcNoon(selected))}
            <span aria-hidden> · </span>
            {dateFormat.hijri.format(utcNoon(addDays(selected, settings.hijriOffset)))}
          </p>
        </div>
        {selected !== today ? (
          <button
            type="button"
            onClick={() => setPicked(null)}
            className="rounded-pill border border-border px-4 py-2 text-caption font-semibold text-fg transition-colors hover:bg-surface-subtle"
          >
            {t('salah.backToToday')}
          </button>
        ) : null}
      </motion.header>

      {(() => {
        const prayed = PRAYER_NAMES.filter(
          (p) => dayLog[p] === 'jamaat' || dayLog[p] === 'alone' || dayLog[p] === 'qaza',
        ).length;
        const jamaat = PRAYER_NAMES.filter((p) => dayLog[p] === 'jamaat').length;
        const nf = new Intl.NumberFormat(locale);
        return (
          <section className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5">
            <div className="grid gap-1">
              <p className="text-caption font-medium text-fg-muted">{t('home.pulse.salah')}</p>
              <p className="text-h2 font-bold text-fg tabular-nums">
                {nf.format(prayed)} / {nf.format(5)}
                <span className="ml-2 text-caption font-normal text-fg-muted">
                  {t('salah.prayed')}
                </span>
              </p>
              {jamaat > 0 ? (
                <p className="text-micro font-medium text-cerulean-text tabular-nums">
                  {nf.format(jamaat)} {t('status.jamaat')}
                </p>
              ) : null}
            </div>
            <ProgressRing progress={prayed / 5} size={56} stroke={5}>
              <span className="text-micro font-bold text-fg tabular-nums">
                {nf.format(Math.round((prayed / 5) * 100))}%
              </span>
            </ProgressRing>
          </section>
        );
      })()}
      {!scheduleInput || schedule.approximate ? (
        <LocationCard approximate={schedule.approximate} />
      ) : null}

      {saveError ? (
        <p
          role="alert"
          className="rounded-md border border-terracotta bg-terracotta/10 px-4 py-2 text-caption text-fg"
        >
          {t('salah.saveFailed')}
        </p>
      ) : null}

      <div className="grid gap-4" aria-busy={days === undefined}>
        {PRAYER_NAMES.map((p) => (
          <PrayerRow
            key={p}
            prayer={p}
            status={dayLog[p] as SalahStatus | undefined}
            time={selectedSchedule ? timeFormat.format(selectedSchedule[p]) : null}
            isCurrent={currentPrayer === p}
            disabled={days === undefined}
            extras={extrasFor(p)}
            onChange={onChange}
          />
        ))}
      </div>

      <NaflCard
        tahajjudStatus={
          details?.tahajjud === true || details?.tahajjud === 'prayed'
            ? 'prayed'
            : details?.tahajjud === 'missed'
              ? 'missed'
              : null
        }
        tahajjudRakat={details?.tahajjudRakat ?? 2}
        duhaStatus={
          sunnah.duha === true || sunnah.duha === 'prayed'
            ? 'prayed'
            : sunnah.duha === 'missed'
              ? 'missed'
              : null
        }
        disabled={days === undefined}
        onChangeTahajjud={(v: NaflStatus) =>
          patchDetails({
            tahajjud: v ?? false,
            ...(v === 'prayed' && !details?.tahajjudRakat ? { tahajjudRakat: 2 } : {}),
          })
        }
        onChangeTahajjudRakat={(r) => patchDetails({ tahajjud: 'prayed', tahajjudRakat: r })}
        onChangeDuha={(v: NaflStatus) =>
          patchDetails({ sunnahKey: 'duha', sunnahValue: v ?? false })
        }
      />

      <SalahHeatmap today={today} selected={selected} days={days} onSelect={setPicked} />
    </div>
  );
}
