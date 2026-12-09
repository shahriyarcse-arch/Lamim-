'use client';

import { updateProfile, updateSettings } from '@lamim/db';
import { useId, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { ThemeToggle } from '@/components/app/theme';
import { Segmented } from '@/components/settings/segmented';
import { useSync } from '@/components/sync/sync-provider';
import { ApiError } from '@/lib/api-client';
import type { Lang, MessageKey } from '@/lib/i18n';

const inputClass =
  'w-full rounded-md border border-border bg-surface px-4 py-2 text-body text-fg placeholder:text-fg-subtle focus:outline-2 focus:outline-focus';

/**
 * 2-step first-run onboarding wizard:
 *   Step 1: Language + Name (with a shortcut for returning users to sign in directly)
 *   Step 2: Cloud Account Sign Up / Sign In (Neon Postgres) with a local-only fallback
 */
export function OnboardingWizard() {
  const { db, profileId, lang, t, completeOnboarding } = useApp();
  const sync = useSync();

  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [networkUnreachable, setNetworkUnreachable] = useState(false);

  const ids = {
    name: useId(),
    email: useId(),
    password: useId(),
    hint: useId(),
  };

  const handleLanguageChange = async (nextLang: Lang) => {
    try {
      await updateSettings(db, profileId, { lang: nextLang });
    } catch {
      // Non-fatal: keep UI responsive even if a rapid double-tap races.
    }
  };

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('onboarding.nameRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile(db, profileId, { name: trimmed });
      setMode('register');
      setStep(2);
    } catch {
      setError(t('onboarding.nameRequired'));
    } finally {
      setBusy(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNetworkUnreachable(false);
    try {
      await sync.signIn(mode, email, password);
      await completeOnboarding();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'invalid';
      if (code === 'network') {
        setNetworkUnreachable(true);
      }
      setError(t(`account.err.${code}` as MessageKey));
    } finally {
      setBusy(false);
    }
  };

  const handleLocalOnly = async () => {
    setBusy(true);
    try {
      await completeOnboarding();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-app">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg border border-border bg-surface p-1 shadow-card">
            <svg viewBox="130 60 280 335" className="size-full" aria-hidden>
              <defs>
                <linearGradient id="onb_vG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C25E5E" />
                  <stop offset="100%" stopColor="#A45EAA" />
                </linearGradient>
                <linearGradient id="onb_fG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C05683" />
                  <stop offset="45%" stopColor="#A45EAA" />
                  <stop offset="100%" stopColor="#656EC9" />
                </linearGradient>
                <linearGradient id="onb_sG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2D1B4E" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0.98" />
                </linearGradient>
                <linearGradient id="onb_hG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#656EC9" />
                  <stop offset="50%" stopColor="#007CD3" />
                  <stop offset="100%" stopColor="#00A3E0" />
                </linearGradient>
              </defs>
              <path
                d="M140,115 C140,82 172,60 205,75 L240,92 C252,98 252,112 252,122 L252,325 L140,375Z"
                fill="url(#onb_vG)"
              />
              <path d="M175,255 L252,300 L252,385 L175,340Z" fill="url(#onb_sG)" />
              <path
                d="M140,195 C140,182 150,175 162,180 L252,130 L252,325 L140,375Z"
                fill="url(#onb_fG)"
                opacity="0.97"
              />
              <path
                d="M175,300 L350,300 C382,300 400,320 400,344 C400,368 382,385 350,385 L175,385Z"
                fill="url(#onb_hG)"
              />
            </svg>
          </span>
          <span className="bg-celestial bg-clip-text text-h3 font-bold text-transparent">
            {t('app.brand')}
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="grid place-items-center px-4 pb-12">
        <section
          aria-labelledby="onboarding-title"
          className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between gap-4">
            <span className="text-caption font-semibold text-cerulean-text">
              {t('onboarding.step', { step })}
            </span>
            <div className="flex gap-1.5" aria-hidden>
              <span className="h-1.5 w-8 rounded-pill bg-cerulean-strong" />
              <span
                className={`h-1.5 w-8 rounded-pill transition-colors duration-200 ${
                  step === 2 ? 'bg-cerulean-strong' : 'bg-surface-subtle'
                }`}
              />
            </div>
          </div>

          {step === 1 ? (
            <form onSubmit={(e) => void handleStep1Submit(e)} className="grid gap-5">
              <div className="grid gap-1.5">
                <h1 id="onboarding-title" className="text-h2 font-bold text-fg">
                  {t('onboarding.welcomeTitle')}
                </h1>
                <p className="text-body text-fg-muted">{t('onboarding.welcomeSubtitle')}</p>
              </div>

              <Segmented<Lang>
                legend={t('onboarding.languageLabel')}
                value={lang}
                onChange={(v) => void handleLanguageChange(v)}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'bn', label: 'বাংলা' },
                ]}
              />

              <div className="grid gap-1.5">
                <label htmlFor={ids.name} className="text-caption font-semibold text-fg">
                  {t('onboarding.nameLabel')}
                </label>
                <input
                  id={ids.name}
                  type="text"
                  autoComplete="name"
                  maxLength={60}
                  placeholder={t('onboarding.namePlaceholder')}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  className={inputClass}
                />
              </div>

              {error ? (
                <p role="alert" className="text-caption text-terracotta-text">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-pill bg-cerulean-strong px-6 py-3 text-body font-semibold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-60"
              >
                {t('onboarding.continue')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNetworkUnreachable(false);
                  setMode('login');
                  setStep(2);
                }}
                className="justify-self-center text-caption font-semibold text-cerulean-text hover:underline"
              >
                {t('onboarding.alreadyHaveAccount')}
              </button>
            </form>
          ) : (
            <div className="grid gap-5">
              <div className="grid gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNetworkUnreachable(false);
                    setStep(1);
                  }}
                  className="justify-self-start text-caption font-semibold text-fg-muted hover:text-fg"
                >
                  ← {t('onboarding.back')}
                </button>
                <h1 id="onboarding-title" className="text-h2 font-bold text-fg">
                  {t('onboarding.cloudTitle')}
                </h1>
                <p className="text-body text-fg-muted">{t('onboarding.cloudSubtitle')}</p>
              </div>

              <form onSubmit={(e) => void handleStep2Submit(e)} className="grid gap-4">
                <Segmented<'register' | 'login'>
                  legend={t('account.mode')}
                  value={mode}
                  onChange={(v) => {
                    setMode(v);
                    setError(null);
                  }}
                  options={[
                    { value: 'register', label: t('account.register') },
                    { value: 'login', label: t('account.signIn') },
                  ]}
                />

                <div className="grid gap-1">
                  <label htmlFor={ids.email} className="text-caption font-semibold text-fg">
                    {t('account.email')}
                  </label>
                  <input
                    id={ids.email}
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-1">
                  <label htmlFor={ids.password} className="text-caption font-semibold text-fg">
                    {t('account.password')}
                  </label>
                  <input
                    id={ids.password}
                    type="password"
                    required
                    minLength={mode === 'register' ? 10 : 1}
                    maxLength={128}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    aria-describedby={mode === 'register' ? ids.hint : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                  {mode === 'register' ? (
                    <p id={ids.hint} className="text-caption text-fg-muted">
                      {t('account.passwordHint')}
                    </p>
                  ) : null}
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="grid gap-2 rounded-lg border border-terracotta/40 bg-terracotta/10 p-3"
                  >
                    <p className="text-caption font-semibold text-terracotta-text">{error}</p>
                    {networkUnreachable ? (
                      <p className="text-caption text-fg-muted">{t('onboarding.networkHint')}</p>
                    ) : null}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-pill bg-cerulean-strong px-6 py-3 text-body font-semibold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-60"
                >
                  {mode === 'register' ? t('account.submitRegister') : t('account.submitSignIn')}
                </button>
              </form>

              <div className="grid gap-2 border-t border-border pt-4 text-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleLocalOnly()}
                  className="w-full rounded-pill border border-border px-4 py-2.5 text-caption font-semibold text-fg transition-colors duration-200 hover:bg-surface-subtle disabled:opacity-60"
                >
                  {t('onboarding.skipLocal')}
                </button>
                <p className="text-micro text-fg-muted">{t('onboarding.localWarning')}</p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
