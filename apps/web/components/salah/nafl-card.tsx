'use client';

import { MoonStar, Sparkles, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

const RAKAT_OPTIONS = [2, 4, 6, 8, 12] as const;

interface Props {
  tahajjud: boolean;
  tahajjudRakat: number;
  duha: boolean;
  disabled: boolean;
  onToggleTahajjud: (next: boolean) => void;
  onChangeTahajjudRakat: (rakat: number) => void;
  onToggleDuha: (next: boolean) => void;
}

/**
 * Voluntary night & morning prayers (Tahajjud with quick rakat pills + Duha/Ishraq).
 */
export const NaflCard = memo(function NaflCard({
  tahajjud,
  tahajjudRakat,
  duha,
  disabled,
  onToggleTahajjud,
  onChangeTahajjudRakat,
  onToggleDuha,
}: Props) {
  const { t, locale } = useApp();
  const reduce = useReducedMotion();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  return (
    <AnimatedCard labelledBy="nafl-heading" delay={0.08} className="grid gap-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl bg-violet/12 text-violet-text">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <h2 id="nafl-heading" className="text-lead font-semibold text-fg">
          {t('salah.nafl.title')}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Tahajjud card */}
        <div
          className={`grid gap-3 rounded-2xl border p-4 transition-colors ${
            tahajjud ? 'border-violet/40 bg-violet/6' : 'border-border bg-surface-subtle/40'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-iris/12 text-iris-text">
                <MoonStar className="size-4.5" aria-hidden />
              </span>
              <span className="text-body font-semibold text-fg">{t('salah.nafl.tahajjud')}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={tahajjud}
              disabled={disabled}
              onClick={() => onToggleTahajjud(!tahajjud)}
              className={`relative h-7 w-12 shrink-0 rounded-pill border transition-colors ${
                tahajjud ? 'border-transparent bg-violet-strong' : 'border-border bg-surface-subtle'
              }`}
            >
              <span
                className={`block size-5 rounded-pill bg-white shadow-sm transition-transform ${
                  tahajjud ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {tahajjud ? (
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
          className={`flex items-center justify-between gap-3 self-start rounded-2xl border p-4 transition-colors ${
            duha ? 'border-cerulean/40 bg-cerulean/6' : 'border-border bg-surface-subtle/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-terracotta/12 text-terracotta-text">
              <Sun className="size-4.5" aria-hidden />
            </span>
            <span className="text-body font-semibold text-fg">{t('salah.nafl.duha')}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={duha}
            disabled={disabled}
            onClick={() => onToggleDuha(!duha)}
            className={`relative h-7 w-12 shrink-0 rounded-pill border transition-colors ${
              duha ? 'border-transparent bg-cerulean-strong' : 'border-border bg-surface-subtle'
            }`}
          >
            <span
              className={`block size-5 rounded-pill bg-white shadow-sm transition-transform ${
                duha ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>
    </AnimatedCard>
  );
});
