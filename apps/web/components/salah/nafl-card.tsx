'use client';

import { Moon, Sparkles, Sun } from 'lucide-react';
import { memo, useMemo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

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
 * Voluntary night & morning prayers (Tahajjud with rakat stepper + Duha/Ishraq).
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
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  return (
    <AnimatedCard labelledBy="nafl-heading" delay={0.08} className="grid gap-4">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-xl bg-violet/12 text-violet-text">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <h2 id="nafl-heading" className="text-lead font-semibold text-fg">
          {t('salah.nafl.title')}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/40 p-3.5">
          <div className="flex items-center gap-2.5">
            <Moon className="size-4 text-iris-text" aria-hidden />
            <div className="grid">
              <span className="text-body font-semibold text-fg">{t('salah.nafl.tahajjud')}</span>
              {tahajjud ? (
                <div className="mt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={disabled || tahajjudRakat <= 2}
                    onClick={() => onChangeTahajjudRakat(Math.max(2, tahajjudRakat - 2))}
                    className="grid size-6 place-items-center rounded-md border border-border bg-surface text-caption font-bold text-fg disabled:opacity-40"
                    aria-label="-2"
                  >
                    -
                  </button>
                  <span className="text-micro font-medium text-fg-muted tabular-nums">
                    {nf.format(tahajjudRakat || 2)} {t('salah.nafl.rakat')}
                  </span>
                  <button
                    type="button"
                    disabled={disabled || tahajjudRakat >= 12}
                    onClick={() => onChangeTahajjudRakat(Math.min(12, (tahajjudRakat || 2) + 2))}
                    className="grid size-6 place-items-center rounded-md border border-border bg-surface text-caption font-bold text-fg disabled:opacity-40"
                    aria-label="+2"
                  >
                    +
                  </button>
                </div>
              ) : null}
            </div>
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

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/40 p-3.5">
          <div className="flex items-center gap-2.5">
            <Sun className="size-4 text-terracotta-text" aria-hidden />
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
