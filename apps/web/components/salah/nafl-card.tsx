'use client';

import { Moon, MoonStar, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

const RAKAT_OPTIONS = [2, 4, 6, 8, 12] as const;

export type NaflStatus = 'prayed' | 'missed' | null;

interface Props {
  tahajjudStatus: NaflStatus;
  tahajjudRakat: number;
  duhaStatus: NaflStatus;
  disabled: boolean;
  onChangeTahajjud: (next: NaflStatus) => void;
  onChangeTahajjudRakat: (rakat: number) => void;
  onChangeDuha: (next: NaflStatus) => void;
}

/**
 * Voluntary night & morning prayers (Tahajjud with quick rakat pills + Duha/Ishraq),
 * using the same Prayed / Missed / Clear pill controls as Farz prayers.
 */
export const NaflCard = memo(function NaflCard({
  tahajjudStatus,
  tahajjudRakat,
  duhaStatus,
  disabled,
  onChangeTahajjud,
  onChangeTahajjudRakat,
  onChangeDuha,
}: Props) {
  const { t, locale } = useApp();
  const reduce = useReducedMotion();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  return (
    <AnimatedCard labelledBy="nafl-heading" delay={0.08} className="grid gap-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl bg-violet/12 text-violet-text">
          <Moon className="size-4" aria-hidden />
        </span>
        <h2 id="nafl-heading" className="text-body font-semibold text-fg sm:text-lead">
          {t('salah.nafl.title')}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Tahajjud card */}
        <div
          className={`grid gap-3 rounded-2xl border p-4 transition-colors ${
            tahajjudStatus === 'prayed'
              ? 'border-violet/40 bg-violet/6'
              : tahajjudStatus === 'missed'
                ? 'border-terracotta/40 bg-terracotta/6'
                : 'border-border bg-surface-subtle/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-xl bg-iris/12 text-iris-text sm:size-9">
                <MoonStar className="size-4" aria-hidden />
              </span>
              <span className="text-body font-semibold text-fg">{t('salah.nafl.tahajjud')}</span>
            </div>
            {tahajjudStatus !== null ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeTahajjud(null)}
                className="text-caption font-medium text-fg-muted hover:text-fg disabled:opacity-45"
              >
                {t('salah.clear')}
              </button>
            ) : null}
          </div>

          <div
            role="radiogroup"
            aria-label={t('salah.nafl.tahajjud')}
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={tahajjudStatus === 'prayed'}
              disabled={disabled}
              onClick={() => onChangeTahajjud(tahajjudStatus === 'prayed' ? null : 'prayed')}
              className={`flex min-h-10 items-center justify-center rounded-pill border px-3 py-1.5 text-caption font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-45 ${
                tahajjudStatus === 'prayed'
                  ? 'border-transparent bg-violet-strong text-white shadow-card'
                  : 'border-border bg-surface text-fg hover:border-border-strong'
              }`}
            >
              {t('salah.nafl.prayed')}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={tahajjudStatus === 'missed'}
              disabled={disabled}
              onClick={() => onChangeTahajjud(tahajjudStatus === 'missed' ? null : 'missed')}
              className={`flex min-h-10 items-center justify-center rounded-pill border px-3 py-1.5 text-caption font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-45 ${
                tahajjudStatus === 'missed'
                  ? 'border-transparent bg-terracotta-strong text-white shadow-card'
                  : 'border-border bg-surface text-fg hover:border-border-strong'
              }`}
            >
              {t('status.missed')}
            </button>
          </div>

          {tahajjudStatus === 'prayed' ? (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
              {RAKAT_OPTIONS.map((r) => {
                const active = (tahajjudRakat || 2) === r;
                return (
                  <motion.button
                    key={r}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChangeTahajjudRakat(r)}
                    {...(reduce ? {} : { whileTap: { scale: 0.94 } })}
                    className={`rounded-pill border px-2.5 py-1 text-micro font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-transparent bg-violet-strong text-white'
                        : 'border-border bg-surface text-fg-muted hover:text-fg'
                    }`}
                  >
                    {nf.format(r)} {t('salah.nafl.rakat')}
                  </motion.button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Duha / Ishraq card */}
        <div
          className={`grid gap-3 self-start rounded-2xl border p-4 transition-colors ${
            duhaStatus === 'prayed'
              ? 'border-cerulean/40 bg-cerulean/6'
              : duhaStatus === 'missed'
                ? 'border-terracotta/40 bg-terracotta/6'
                : 'border-border bg-surface-subtle/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-xl bg-terracotta/12 text-terracotta-text sm:size-9">
                <Sun className="size-4" aria-hidden />
              </span>
              <span className="text-body font-semibold text-fg">{t('salah.nafl.duha')}</span>
            </div>
            {duhaStatus !== null ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeDuha(null)}
                className="text-caption font-medium text-fg-muted hover:text-fg disabled:opacity-45"
              >
                {t('salah.clear')}
              </button>
            ) : null}
          </div>

          <div
            role="radiogroup"
            aria-label={t('salah.nafl.duha')}
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={duhaStatus === 'prayed'}
              disabled={disabled}
              onClick={() => onChangeDuha(duhaStatus === 'prayed' ? null : 'prayed')}
              className={`flex min-h-10 items-center justify-center rounded-pill border px-3 py-1.5 text-caption font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-45 ${
                duhaStatus === 'prayed'
                  ? 'border-transparent bg-cerulean-strong text-white shadow-card'
                  : 'border-border bg-surface text-fg hover:border-border-strong'
              }`}
            >
              {t('salah.nafl.prayed')}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={duhaStatus === 'missed'}
              disabled={disabled}
              onClick={() => onChangeDuha(duhaStatus === 'missed' ? null : 'missed')}
              className={`flex min-h-10 items-center justify-center rounded-pill border px-3 py-1.5 text-caption font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-45 ${
                duhaStatus === 'missed'
                  ? 'border-transparent bg-terracotta-strong text-white shadow-card'
                  : 'border-border bg-surface text-fg hover:border-border-strong'
              }`}
            >
              {t('status.missed')}
            </button>
          </div>
        </div>
      </div>
    </AnimatedCard>
  );
});
