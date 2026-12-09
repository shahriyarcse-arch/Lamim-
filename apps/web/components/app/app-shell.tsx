'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { AppProvider, useApp } from './app-provider';
import { BottomDock } from './bottom-dock';
import { ServiceWorkerRegistrar } from './sw-register';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';
import { SyncChip } from '@/components/sync/account-card';
import { SyncProvider } from '@/components/sync/sync-provider';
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
  const { onboardingComplete } = useApp();

  if (!onboardingComplete) {
    return <OnboardingWizard />;
  }

  return (
    <>
      <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-app">
        <header className="sticky top-0 z-(--z-dock) border-b border-border bg-app/85 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-2 sm:px-6 lg:px-8">
            <span className="bg-celestial bg-clip-text text-h3 font-bold text-transparent">
              Lamim
            </span>
            <div className="flex items-center gap-2">
              <SyncChip />
              <ThemeToggle />
            </div>
          </div>
        </header>
        {/* Bottom padding keeps content clear of the fixed dock. */}
        <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-32 sm:px-6 lg:px-8">{children}</main>
      </div>
      <BottomDock />
    </>
  );
}
