'use client';

import { FX_MICRO, parseFxRateMicro } from '@lamim/core';
import { setFxRate } from '@lamim/db';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { fetchLiveUsdToBdtRate } from '@/lib/fx-live';
import { inputClass, primaryButton, secondaryButton } from './money-field';
import { financeErrorMessage, type FinanceData } from './use-finance';

const STALE_MS = 3_600_000; // 1 hour

/**
 * Live USD -> BDT exchange rate synced automatically from public FX APIs,
 * with manual override and offline persistence in IndexedDB.
 */
export function FxCard({ data }: { data: FinanceData }) {
  const { db, t, locale } = useApp();
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoAttempted = useRef(false);
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  const df = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  const refreshLive = useCallback(
    async (silent = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      setSyncing(true);
      if (!silent) setError(null);
      try {
        const { rateMicro, source } = await fetchLiveUsdToBdtRate();
        await setFxRate(db, rateMicro, Date.now(), source);
        setError(null);
      } catch {
        if (!silent) setError(t('finance.fx.failed'));
      } finally {
        setSyncing(false);
      }
    },
    [db, t],
  );

  useEffect(() => {
    if (autoAttempted.current) return;
    const isMissingOrStale =
      !data.fx || !data.fx.source.startsWith('live') || Date.now() - data.fx.at > STALE_MS;
    if (isMissingOrStale) {
      autoAttempted.current = true;
      void refreshLive(true);
    }
  }, [data.fx, refreshLive]);

  const save = () => {
    try {
      const micro = parseFxRateMicro(draft);
      setFxRate(db, micro, Date.now(), 'manual')
        .then(() => {
          setEditing(false);
          setError(null);
        })
        .catch((e: unknown) => setError(financeErrorMessage(e, t)));
    } catch (e) {
      setError(financeErrorMessage(e, t));
    }
  };

  return (
    <AnimatedCard labelledBy="fx-heading" delay={0.14} className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-cerulean/10 text-cerulean-text">
            <ArrowLeftRight className="size-4" aria-hidden />
          </span>
          <h2 id="fx-heading" className="text-lead font-semibold text-fg">
            {t('finance.fx.title')}
          </h2>
          {data.fx?.source.startsWith('live') ? (
            <span className="inline-flex items-center gap-1 rounded-pill bg-cerulean/12 px-2 py-0.5 text-micro font-semibold text-cerulean-text">
              <span className="size-1.5 rounded-full bg-cerulean-strong" aria-hidden />
              {t('finance.fx.live')}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={() => void refreshLive(false)}
            className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-subtle/60 px-3 py-1.5 text-caption font-semibold text-fg transition-colors hover:bg-surface-subtle disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden />
            {syncing ? t('finance.fx.refreshing') : t('finance.fx.refresh')}
          </button>
          {!editing ? (
            <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>
              {t('finance.fx.edit')}
            </button>
          ) : null}
        </div>
      </div>

      {data.fx ? (
        <div className="grid gap-1">
          <p className="text-h3 font-bold text-fg tabular-nums">
            {t('finance.fx.current', { rate: nf.format(data.fx.rateMicro / FX_MICRO) })}
          </p>
          <p className="text-caption text-fg-muted">
            {t('finance.fx.source', { date: df.format(data.fx.at), source: data.fx.source })}
          </p>
        </div>
      ) : (
        <p className="text-caption text-fg-muted">{t('finance.fx.missing')}</p>
      )}

      {editing ? (
        <form
          className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="grid gap-1">
            <label htmlFor={id} className="text-caption font-medium text-fg-muted">
              {t('finance.fx.label')}
            </label>
            <input
              id={id}
              inputMode="decimal"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <button type="submit" className={primaryButton}>
            {t('finance.fx.save')}
          </button>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="text-caption text-terracotta-text">
          {error}
        </p>
      ) : null}
    </AnimatedCard>
  );
}
