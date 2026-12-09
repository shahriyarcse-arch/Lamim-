'use client';

import { getProfile } from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { Globe, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/components/app/app-provider';
import { PrayerSettingsCard } from '@/components/settings/prayer-settings-card';
import { PreferencesCard } from '@/components/settings/preferences-card';
import { ProfileCard } from '@/components/settings/profile-card';

export default function ProfilePage() {
  const { db, profileId, settings, t } = useApp();
  const reduce = useReducedMotion();
  const profile = useLiveQuery(() => getProfile(db, profileId), [db, profileId]);
  const initial = (profile?.name?.trim()?.[0] ?? 'L').toUpperCase();

  return (
    <div className="grid gap-6">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex items-center gap-4">
          <div className="bg-celestial grid size-14 shrink-0 place-items-center rounded-2xl text-h2 font-bold text-white shadow-card">
            {initial}
          </div>
          <div className="grid gap-0.5">
            <h1 className="text-h2 font-bold text-fg">{profile?.name || t('profile.title')}</h1>
            <p className="text-caption text-fg-muted">{t('profile.title')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-micro font-semibold text-fg-muted">
          <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-subtle/60 px-3 py-1">
            <Globe className="size-3.5 text-cerulean-text" aria-hidden />
            {settings.lang === 'bn' ? 'বাংলা' : 'English'}
          </span>
          {settings.lat !== null && settings.lng !== null ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-subtle/60 px-3 py-1">
              <MapPin className="size-3.5 text-violet-text" aria-hidden />
              GPS
            </span>
          ) : null}
        </div>
      </motion.header>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-6">
          {profile ? (
            <ProfileCard profile={profile} />
          ) : (
            <div aria-busy className="min-h-48 animate-pulse rounded-2xl bg-surface-subtle" />
          )}
          <PreferencesCard />
        </div>
        <PrayerSettingsCard />
      </div>
    </div>
  );
}
