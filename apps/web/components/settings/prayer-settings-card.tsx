'use client';

import { PRAYER_NAMES } from '@lamim/core';
import { LocateFixed, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { usePrayerSchedule } from '@/components/salah/use-prayer-schedule';
import { AnimatedCard } from '@/components/ui/animated-card';
import { refreshLocation } from '@/lib/location';

/**
 * Location & live prayer-times preview card.
 * Regional calculation defaults are resolved automatically — no cluttered method toggles.
 */
export function PrayerSettingsCard() {
  const { db, profileId, settings, t, locale } = useApp();
  const reduce = useReducedMotion();
  const schedule = usePrayerSchedule();
  const [locState, setLocState] = useState<'idle' | 'busy' | 'ok' | 'failed'>('idle');
  const nf = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }), [locale]);
  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  );
  const inBangladeshZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Dhaka',
    [],
  );

  const locate = () => {
    setLocState('busy');
    void refreshLocation(db, profileId).then((r) => setLocState(r === 'ok' ? 'ok' : 'failed'));
  };

  return (
    <AnimatedCard labelledBy="prayer-settings-heading" delay={0.12} className="grid gap-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl bg-violet/10 text-violet-text">
          <MapPin className="size-4" aria-hidden />
        </span>
        <h2 id="prayer-settings-heading" className="text-lead font-semibold text-fg">
          {t('prayerSettings.title')}
        </h2>
      </div>

      <div className="grid gap-3 rounded-xl border border-border/70 bg-surface-subtle/40 p-4">
        <div className="grid gap-1">
          <h3 className="text-caption font-semibold text-fg">{t('prayerSettings.location')}</h3>
          <p className="text-caption text-fg-muted" data-testid="location-value">
            {settings.lat !== null && settings.lng !== null
              ? t('prayerSettings.location.coords', {
                  lat: nf.format(settings.lat),
                  lng: nf.format(settings.lng),
                })
              : inBangladeshZone
                ? t('prayerSettings.location.none')
                : t('prayerSettings.location.noneElsewhere')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            onClick={locate}
            disabled={locState === 'busy'}
            {...(reduce ? {} : { whileTap: { scale: 0.96 } })}
            className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-4 py-2 text-caption font-semibold text-fg transition-colors hover:bg-surface-subtle disabled:opacity-60"
          >
            <LocateFixed
              className={`size-3.5 ${locState === 'busy' ? 'animate-spin' : ''}`}
              aria-hidden
            />
            {locState === 'busy'
              ? t('prayerSettings.location.updating')
              : t('prayerSettings.location.update')}
          </motion.button>
          {locState === 'ok' || locState === 'failed' ? (
            <p
              role={locState === 'ok' ? 'status' : 'alert'}
              className={`text-caption font-medium ${
                locState === 'ok' ? 'text-cerulean-text' : 'text-terracotta-text'
              }`}
            >
              {t(
                locState === 'ok'
                  ? 'prayerSettings.location.updated'
                  : 'prayerSettings.location.failed',
              )}
            </p>
          ) : null}
        </div>
      </div>

      {schedule.today ? (
        <div className="grid gap-3 rounded-xl border border-border/70 bg-surface-subtle/40 p-4">
          <h3 className="text-caption font-semibold text-fg">{t('prayerSettings.preview')}</h3>
          <dl
            className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5"
            data-testid="prayer-preview"
          >
            {PRAYER_NAMES.map((p) => (
              <div key={p} className="grid gap-1 rounded-lg border border-border/50 bg-surface p-2">
                <dt className="text-micro font-medium text-fg-muted">{t(`prayer.${p}`)}</dt>
                <dd className="text-caption font-bold text-fg tabular-nums">
                  {timeFormat.format(schedule.today![p])}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </AnimatedCard>
  );
}
