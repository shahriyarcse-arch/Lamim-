'use client';

import { bootstrap, getProfile, getSettings, type LamimDB, type Settings } from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getDb } from '@/lib/db';
import { createT, locale, type Lang, type Translate } from '@/lib/i18n';
import { isOnboardingComplete } from '@/lib/onboarding';

interface AppContextValue {
  db: LamimDB;
  profileId: string;
  profileName: string;
  settings: Settings;
  lang: Lang;
  locale: string;
  t: Translate;
  onboardingComplete: boolean;
  completeOnboarding: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = use(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

type BootState =
  | { status: 'loading' }
  | { status: 'ready'; profileId: string; createdGuest: boolean; hadLegacyData: boolean }
  | { status: 'error'; error: Error };

/** Boot screens render before settings exist: English first (matches SSR), then the browser language. */
function useBootT(): Translate {
  const [t, setT] = useState<Translate>(() => createT('en'));
  useEffect(() => {
    if (navigator.language.toLowerCase().startsWith('bn')) setT(() => createT('bn'));
  }, []);
  return t;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<BootState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const bootT = useBootT();

  useEffect(() => {
    let cancelled = false;
    setBoot({ status: 'loading' });
    bootstrap(getDb(), { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })
      .then((res) => {
        if (!cancelled) {
          setBoot({
            status: 'ready',
            profileId: res.profileId,
            createdGuest: res.createdGuest,
            hadLegacyData:
              res.importResult.status === 'imported' ||
              res.importResult.status === 'already-migrated',
          });
        }
      })
      .catch((error: unknown) => {
        console.error(JSON.stringify({ event: 'app.bootstrap.failed', message: String(error) }));
        if (!cancelled)
          setBoot({
            status: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (boot.status === 'error') {
    return <BootError t={bootT} message={bootT('app.import.failed')} onRetry={retry} />;
  }
  if (boot.status === 'loading') return <BootSplash label={bootT('app.loading')} />;
  return (
    <ReadyProvider
      profileId={boot.profileId}
      createdGuest={boot.createdGuest}
      hadLegacyData={boot.hadLegacyData}
      bootT={bootT}
    >
      {children}
    </ReadyProvider>
  );
}

function ReadyProvider({
  profileId,
  createdGuest,
  hadLegacyData,
  bootT,
  children,
}: {
  profileId: string;
  createdGuest: boolean;
  hadLegacyData: boolean;
  bootT: Translate;
  children: ReactNode;
}) {
  const db = getDb();
  const state = useLiveQuery(async () => {
    const [settings, profile, onboardingMeta, authMeta] = await Promise.all([
      getSettings(db, profileId),
      getProfile(db, profileId),
      db.meta.get('onboardingDone'),
      db.meta.get('auth'),
    ]);
    return {
      settings,
      profile,
      onboardingDone: onboardingMeta?.value === true,
      hasAuth: Boolean(authMeta?.value),
    };
  }, [db, profileId]);

  const completeOnboarding = useCallback(async () => {
    await db.meta.put({ key: 'onboardingDone', value: true });
  }, [db]);

  const settings = state?.settings;
  const profileName = state?.profile?.name ?? 'Guest';
  const lang: Lang = settings?.lang ?? 'en';
  const onboardingComplete = Boolean(
    state &&
    isOnboardingComplete({
      onboardingDone: state.onboardingDone,
      hasAuth: state.hasAuth,
      profileName: state.profile?.name,
      createdGuest,
      hadLegacyData,
    }),
  );

  const value = useMemo<AppContextValue | null>(
    () =>
      settings
        ? {
            db,
            profileId,
            profileName,
            settings,
            lang,
            locale: locale(lang),
            t: createT(lang),
            onboardingComplete,
            completeOnboarding,
          }
        : null,
    [db, profileId, profileName, settings, lang, onboardingComplete, completeOnboarding],
  );

  useEffect(() => {
    if (value) document.documentElement.lang = value.lang;
  }, [value]);

  if (!value) return <BootSplash label={bootT('app.loading')} />;
  return <AppContext value={value}>{children}</AppContext>;
}

function BootSplash({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center bg-app">
      <div className="grid justify-items-center gap-4">
        <span aria-hidden className="bg-celestial size-12 animate-pulse rounded-full" />
        <p className="text-body text-fg-muted">{label}</p>
      </div>
    </div>
  );
}

export function BootError({
  t,
  message,
  onRetry,
}: {
  t: Translate;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="grid min-h-dvh place-items-center bg-app px-4">
      <div className="grid max-w-sm gap-4 rounded-lg border border-border bg-surface p-6 text-center shadow-card">
        <h1 className="text-h3 font-semibold text-fg">{t('app.error.title')}</h1>
        <p className="text-body text-fg-muted">{message}</p>
        <p className="text-body text-fg-muted">{t('app.error.body')}</p>
        <button
          type="button"
          onClick={onRetry}
          className="justify-self-center rounded-pill bg-cerulean-strong px-6 py-2 font-semibold text-white transition-[filter] hover:brightness-110 active:brightness-95"
        >
          {t('app.error.retry')}
        </button>
      </div>
    </div>
  );
}
