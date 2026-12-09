'use client';

import { dhikrMilestone } from '@lamim/core';
import {
  addCustomDhikrPreset,
  decrementDhikr,
  getCustomDhikrPresets,
  getDhikrCounts,
  incrementDhikr,
  resetDhikr,
} from '@lamim/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { Heart, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { ProgressRing } from '@/components/dhikr/progress-ring';
import { useMinuteClock } from '@/components/salah/use-clock';
import { BUILT_IN_PRESETS, type DhikrPreset } from '@/lib/dhikr-presets';

const SELECTED_KEY = 'lamim:dhikr:preset';

function vibrate(pattern: number | number[]) {
  try {
    if ('vibrate' in navigator && (navigator.userActivation?.hasBeenActive ?? true)) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* unsupported (iOS Safari) */
  }
}

export default function DhikrPage() {
  const { db, profileId, t, lang, locale } = useApp();
  const reduce = useReducedMotion();
  const { wakingDate: today } = useMinuteClock();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const custom = useLiveQuery(() => getCustomDhikrPresets(db), [db]);
  const presets = useMemo<DhikrPreset[]>(
    () => [
      ...BUILT_IN_PRESETS,
      ...(custom ?? []).map((c) => ({
        id: c.id,
        arabic: c.arabic ?? '',
        latin: c.latin,
        bn: c.latin,
        meaning: c.meaning ?? '',
        meaningBn: c.meaning ?? '',
        target: c.target,
        custom: true,
      })),
    ],
    [custom],
  );

  const [selectedId, setSelectedId] = useState<string>(BUILT_IN_PRESETS[0]!.id);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SELECTED_KEY);
      if (saved) setSelectedId(saved);
    } catch {
      /* ignore */
    }
  }, []);
  const preset = presets.find((p) => p.id === selectedId) ?? presets[0]!;

  const counts = useLiveQuery(() => getDhikrCounts(db, profileId, today), [db, profileId, today]);
  const count = counts?.[preset.id] ?? 0;
  const total = Object.values(counts ?? {}).reduce((a, b) => a + b, 0);
  const milestone = dhikrMilestone(count, preset.target);

  const [pulseKey, setPulseKey] = useState(0);
  const [tapRipple, setTapRipple] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newArabic, setNewArabic] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newTarget, setNewTarget] = useState('33');
  const [announce, setAnnounce] = useState('');
  const [error, setError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const select = (id: string) => {
    setSelectedId(id);
    setConfirmReset(false);
    try {
      localStorage.setItem(SELECTED_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const tap = useCallback(() => {
    vibrate(15);
    setError(false);
    setTapRipple((k) => k + 1);
    incrementDhikr(db, { profileId, date: today, presetId: preset.id })
      .then((next) => {
        if (dhikrMilestone(next, preset.target).reached) {
          vibrate([30, 60, 30]);
          setPulseKey((k) => k + 1);
          setAnnounce(t('dhikr.milestoneReached', { count: next }));
        }
      })
      .catch((err: unknown) => {
        console.error(JSON.stringify({ event: 'dhikr.save.failed', message: String(err) }));
        setError(true);
      });
  }, [db, profileId, today, preset.id, preset.target, t]);

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    resetDhikr(db, { profileId, date: today, presetId: preset.id }).catch(() => setError(true));
  };

  const decrease = useCallback(() => {
    vibrate(10);
    setError(false);
    setConfirmReset(false);
    decrementDhikr(db, { profileId, date: today, presetId: preset.id }).catch(() => setError(true));
  }, [db, profileId, today, preset.id]);

  const name = lang === 'bn' ? preset.bn : preset.latin;

  return (
    <div className="grid gap-5">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <h1 className="text-h1 font-bold text-fg">{t('dhikr.title')}</h1>
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3.5 py-1.5 text-caption font-semibold text-fg-muted shadow-card">
          <Heart className="size-3.5 text-iris-text" aria-hidden />
          {t('dhikr.totalToday', { count: total })}
        </span>
      </motion.header>

      {/* Single-row horizontal scrollable preset pills — hidden scrollbar */}
      <div
        role="radiogroup"
        aria-label={t('dhikr.presets')}
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
      >
        {presets.map((p) => {
          const active = p.id === preset.id;
          const pCount = counts?.[p.id] ?? 0;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => select(p.id)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-caption font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                active
                  ? 'border-transparent bg-violet-strong text-white shadow-card'
                  : 'border-border bg-surface text-fg-muted hover:border-violet/40 hover:bg-surface-subtle hover:text-fg'
              }`}
            >
              <span>{lang === 'bn' ? p.bn : p.latin}</span>
              {pCount > 0 ? (
                <span
                  className={`rounded-pill px-1.5 py-0.5 text-micro tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-surface-subtle text-fg'
                  }`}
                >
                  {nf.format(pCount)}
                </span>
              ) : null}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-dashed border-border bg-surface/60 px-3.5 py-1.5 text-caption font-semibold whitespace-nowrap text-fg-muted transition-colors hover:border-violet/50 hover:text-fg"
        >
          <Plus className="size-3.5" aria-hidden />
          {lang === 'bn' ? 'নতুন' : 'Add'}
        </button>
      </div>

      {/* Celestial tactile tap sanctuary */}
      <div className="bg-dawn relative overflow-hidden rounded-3xl p-px shadow-raised">
        <div className="overflow-hidden rounded-3xl bg-surface/95">
          <button
            type="button"
            onClick={tap}
            aria-label={t('dhikr.tapLabel', { name, count })}
            className="relative grid min-h-[46dvh] w-full touch-manipulation place-items-center gap-4 overflow-hidden p-5 transition-transform duration-150 select-none active:scale-[0.99] sm:min-h-[50dvh] sm:gap-5 sm:p-8"
          >
            {/* Ambient breathing aura */}
            <motion.span
              aria-hidden
              className="bg-celestial pointer-events-none absolute size-72 rounded-full opacity-15 blur-3xl"
              {...(reduce
                ? {}
                : {
                    animate: { scale: [1, 1.08, 1], opacity: [0.12, 0.2, 0.12] },
                    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
                  })}
            />

            {/* Subtle tap ripple */}
            <AnimatePresence>
              {tapRipple > 0 && !reduce ? (
                <motion.span
                  key={tapRipple}
                  aria-hidden
                  initial={{ scale: 0.4, opacity: 0.35 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="pointer-events-none absolute size-56 rounded-full border border-cerulean/40"
                />
              ) : null}
            </AnimatePresence>

            <span className="relative grid justify-items-center gap-1.5 text-center">
              {preset.arabic ? (
                <span lang="ar" dir="rtl" className="font-quran text-quran text-fg">
                  {preset.arabic}
                </span>
              ) : null}
              <span className="text-h3 font-bold text-fg">{name}</span>
              <span className="text-caption text-fg-muted">
                {lang === 'bn' ? preset.meaningBn : preset.meaning}
              </span>
            </span>

            <span className="relative grid place-items-center">
              <ProgressRing progress={milestone.progress} pulseKey={pulseKey} />
              <span className="absolute grid justify-items-center">
                <span className="text-display leading-none font-bold text-fg tabular-nums">
                  {nf.format(count)}
                </span>
                <span className="mt-1 text-caption font-medium text-fg-muted tabular-nums">
                  {t('dhikr.milestone', { count, to: milestone.to })}
                </span>
              </span>
            </span>

            <span className="relative rounded-pill border border-border/60 bg-surface-subtle/60 px-4 py-1 text-micro font-medium text-fg-muted">
              {t('dhikr.tapHint')}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 border-t border-border/50 bg-surface-subtle/30 px-4 py-3 sm:px-6">
            <motion.button
              type="button"
              onClick={decrease}
              disabled={count === 0}
              {...(reduce ? {} : { whileTap: { scale: 0.94 } })}
              className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-4 py-2 text-caption font-semibold text-fg transition-colors hover:bg-surface-subtle disabled:opacity-45"
            >
              <Minus className="size-3.5" aria-hidden />
              {t('dhikr.decrease')}
            </motion.button>
            <motion.button
              type="button"
              onClick={reset}
              disabled={count === 0}
              {...(reduce ? {} : { whileTap: { scale: 0.94 } })}
              className={`inline-flex items-center gap-1.5 rounded-pill border px-4 py-2 text-caption font-semibold transition-colors disabled:opacity-45 ${
                confirmReset
                  ? 'border-transparent bg-terracotta-strong text-white'
                  : 'border-border bg-surface text-fg hover:bg-surface-subtle'
              }`}
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {confirmReset ? t('dhikr.resetConfirm') : t('dhikr.reset')}
            </motion.button>
          </div>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-terracotta bg-terracotta/10 px-4 py-2 text-caption text-fg"
        >
          {t('dhikr.saveFailed')}
        </p>
      ) : null}

      <AnimatePresence>
        {addOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'bn' ? 'নতুন যিকির যোগ করুন' : 'Add custom dhikr'}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            {...(reduce ? {} : { exit: { opacity: 0 } })}
            transition={{ duration: 0.2 }}
            onClick={() => setAddOpen(false)}
            className="fixed inset-0 z-(--z-modal) grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={reduce ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              {...(reduce ? {} : { exit: { opacity: 0, scale: 0.96, y: 10 } })}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                const latin = newName.trim();
                if (!latin) return;
                const targetNum = Math.max(1, Math.min(10_000, Number(newTarget) || 33));
                addCustomDhikrPreset(db, {
                  latin,
                  ...(newArabic.trim() ? { arabic: newArabic.trim() } : {}),
                  ...(newMeaning.trim() ? { meaning: newMeaning.trim() } : {}),
                  target: targetNum,
                })
                  .then((created) => {
                    select(created.id);
                    setNewName('');
                    setNewArabic('');
                    setNewMeaning('');
                    setNewTarget('33');
                    setAddOpen(false);
                  })
                  .catch(() => setError(true));
              }}
              className="relative grid w-full max-w-md gap-4 rounded-2xl border border-border bg-surface p-5 shadow-raised sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lead font-semibold text-fg">
                  {lang === 'bn' ? 'নতুন যিকির যোগ করুন' : 'Add custom dhikr'}
                </h2>
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  aria-label={t('app.close')}
                  className="inline-flex size-8 items-center justify-center rounded-pill border border-border bg-surface-subtle text-fg-muted hover:text-fg"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <div className="grid gap-1.5">
                <label className="text-caption font-semibold text-fg">
                  {lang === 'bn' ? 'যিকিরের নাম' : 'Name'}
                </label>
                <input
                  required
                  maxLength={120}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={
                    lang === 'bn' ? 'যেমন: সুবহানাল্লাহিল আজীম' : 'e.g. SubhanAllahil Azim'
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-body text-fg focus:outline-2 focus:outline-focus"
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-caption font-semibold text-fg">
                  {lang === 'bn' ? 'আরবি (ঐচ্ছিক)' : 'Arabic (optional)'}
                </label>
                <input
                  dir="rtl"
                  maxLength={200}
                  value={newArabic}
                  onChange={(e) => setNewArabic(e.target.value)}
                  placeholder="سُبْحَانَ اللَّهِ الْعَظِيمِ"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 font-quran text-body text-fg focus:outline-2 focus:outline-focus"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <label className="text-caption font-semibold text-fg">
                    {lang === 'bn' ? 'অর্থ (ঐচ্ছিক)' : 'Meaning (optional)'}
                  </label>
                  <input
                    maxLength={200}
                    value={newMeaning}
                    onChange={(e) => setNewMeaning(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-body text-fg focus:outline-2 focus:outline-focus"
                  />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-caption font-semibold text-fg">
                    {lang === 'bn' ? 'লক্ষ্য সংখ্যা' : 'Target'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-body text-fg tabular-nums focus:outline-2 focus:outline-focus"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-pill bg-violet-strong px-6 py-2.5 text-caption font-semibold text-white shadow-card transition-[filter] hover:brightness-110"
              >
                {lang === 'bn' ? 'যোগ করুন' : 'Add dhikr'}
              </button>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
