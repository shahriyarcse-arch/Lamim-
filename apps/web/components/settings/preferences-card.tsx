'use client';

import { updateSettings, type Settings } from '@lamim/db';
import { SlidersHorizontal } from 'lucide-react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { Segmented } from './segmented';

/** Language and theme apply instantly: settings are live-queried by the app shell. */
export function PreferencesCard() {
  const { db, profileId, settings, t } = useApp();

  const save = (patch: Partial<Pick<Settings, 'lang' | 'theme'>>) =>
    updateSettings(db, profileId, patch).catch((e: unknown) =>
      console.error(JSON.stringify({ event: 'settings.save.failed', message: String(e) })),
    );

  return (
    <AnimatedCard labelledBy="prefs-heading" delay={0.08} className="grid gap-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl bg-iris/10 text-iris-text">
          <SlidersHorizontal className="size-4" aria-hidden />
        </span>
        <h2 id="prefs-heading" className="text-lead font-semibold text-fg">
          {t('prefs.title')}
        </h2>
      </div>

      <Segmented<Settings['lang']>
        legend={t('prefs.language')}
        value={settings.lang}
        onChange={(lang) => void save({ lang })}
        options={[
          { value: 'en', label: 'English', lang: 'en' },
          { value: 'bn', label: 'বাংলা', lang: 'bn' },
        ]}
      />

      <Segmented<Settings['theme']>
        legend={t('prefs.theme')}
        value={settings.theme}
        onChange={(theme) => void save({ theme })}
        options={[
          { value: 'light', label: t('prefs.theme.light') },
          { value: 'dark', label: t('prefs.theme.dark') },
          { value: 'system', label: t('prefs.theme.system') },
        ]}
      />
    </AnimatedCard>
  );
}
