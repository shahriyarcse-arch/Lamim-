'use client';

import { Cloud, CloudCheck, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';
import { AccountCard } from '@/components/sync/account-card';
import { SyncProvider, useSync } from '@/components/sync/sync-provider';
import { AppProvider, useApp } from './app-provider';
import { BottomDock } from './bottom-dock';
import { ServiceWorkerRegistrar } from './sw-register';
import { ThemeController, ThemeToggle } from './theme';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <ServiceWorkerRegistrar />
        <SyncProvider>
          <ThemeController />
          <ShellGate>{children}</ShellGate>
        </SyncProvider>
      </AppProvider>
    </MotionConfig>
  );
}

function ShellGate({ children }: { children: ReactNode }) {
  const { onboardingComplete, t } = useApp();
  const sync = useSync();
  const reduce = useReducedMotion();
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accountOpen]);

  if (!onboardingComplete) {
    return <OnboardingWizard />;
  }

  return (
    <>
      <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-app">
        <header className="sticky top-0 z-(--z-dock) border-b border-border bg-app/85 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-2 sm:px-6 lg:px-8">
            <span className="bg-celestial bg-clip-text text-h3 font-bold text-transparent">
              {t('app.brand')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                aria-label={t('account.title')}
                title={t('account.title')}
                className="inline-flex size-10 items-center justify-center rounded-pill border border-border bg-surface text-fg-muted transition-colors duration-200 hover:bg-surface-subtle hover:text-fg"
              >
                {sync.email ? (
                  <CloudCheck className="size-4.5 text-cerulean-text" aria-hidden />
                ) : (
                  <Cloud className="size-4.5" aria-hidden />
                )}
              </button>
              <ThemeToggle />
            </div>
          </div>
        </header>
        {/* Bottom padding keeps content clear of the fixed dock. */}
        <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-32 sm:px-6 lg:px-8">{children}</main>
      </div>
      <BottomDock />

      <AnimatePresence>
        {accountOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('account.title')}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            {...(reduce ? {} : { exit: { opacity: 0 } })}
            transition={{ duration: 0.2 }}
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 z-(--z-modal) grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              {...(reduce ? {} : { exit: { opacity: 0, scale: 0.96, y: 10 } })}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md"
            >
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label={t('app.close')}
                className="absolute top-3 right-3 z-10 inline-flex size-8 items-center justify-center rounded-pill border border-border bg-surface-subtle text-fg-muted hover:text-fg"
              >
                <X className="size-4" aria-hidden />
              </button>
              <AccountCard />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
