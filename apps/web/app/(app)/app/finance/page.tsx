'use client';

import { CURRENCIES, type Currency } from '@lamim/core';
import { updateSettings } from '@lamim/db';
import { ArrowLeftRight, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { CashflowChart } from '@/components/finance/cashflow-chart';
import { EntryForm } from '@/components/finance/entry-form';
import { EntryList } from '@/components/finance/entry-list';
import { FxCard } from '@/components/finance/fx-card';
import { SummaryCard } from '@/components/finance/summary-card';
import { useFinance } from '@/components/finance/use-finance';
import { Vaults } from '@/components/finance/vaults';
import { useMinuteClock } from '@/components/salah/use-clock';

export default function FinancePage() {
  const { db, profileId, settings, t } = useApp();
  const reduce = useReducedMotion();
  const { wakingDate: today } = useMinuteClock();
  const data = useFinance(today.slice(0, 7));
  const [fxOpen, setFxOpen] = useState(false);

  const setCurrency = (currency: Currency) => {
    updateSettings(db, profileId, { currency }).catch((e: unknown) =>
      console.error(JSON.stringify({ event: 'settings.currency.failed', message: String(e) })),
    );
  };

  return (
    <div className="grid gap-6">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <h1 className="text-h1 font-bold text-fg">{t('finance.title')}</h1>
        <div className="flex items-center gap-2">
          {data ? (
            <button
              type="button"
              onClick={() => setFxOpen(true)}
              aria-label={t('finance.fx.title')}
              title={t('finance.fx.title')}
              className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-caption font-semibold text-fg transition-colors hover:bg-surface-subtle"
            >
              <ArrowLeftRight className="size-3.5 text-cerulean-text" aria-hidden />
              <span className="hidden sm:inline">{t('finance.fx.title')}</span>
            </button>
          ) : null}
          <div
            role="radiogroup"
            aria-label={t('finance.currency')}
            className="flex gap-1 rounded-pill bg-surface-subtle p-1"
          >
            {(Object.keys(CURRENCIES) as Currency[]).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={settings.currency === c}
                onClick={() => setCurrency(c)}
                className={`rounded-pill px-4 py-1 text-caption font-semibold transition-colors ${
                  settings.currency === c
                    ? 'bg-violet-strong text-white'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {CURRENCIES[c].symbol} {c}
              </button>
            ))}
          </div>
        </div>
      </motion.header>

      {!data ? (
        <div aria-busy className="min-h-64 animate-pulse rounded-xl bg-surface-subtle" />
      ) : (
        <>
          <SummaryCard data={data} />
          <EntryForm data={data} today={today} />
          <CashflowChart data={data} />
          <EntryList data={data} />
          <Vaults data={data} today={today} />
        </>
      )}

      <AnimatePresence>
        {fxOpen && data ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('finance.fx.title')}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            {...(reduce ? {} : { exit: { opacity: 0 } })}
            transition={{ duration: 0.2 }}
            onClick={() => setFxOpen(false)}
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
                onClick={() => setFxOpen(false)}
                aria-label={t('app.close')}
                className="absolute top-3 right-3 z-10 inline-flex size-8 items-center justify-center rounded-pill border border-border bg-surface-subtle text-fg-muted hover:text-fg"
              >
                <X className="size-4" aria-hidden />
              </button>
              <FxCard data={data} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
