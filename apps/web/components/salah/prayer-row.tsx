'use client';

import { SALAH_STATUSES, type PrayerName, type SalahStatus } from '@lamim/core';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo } from 'react';
import { useApp } from '@/components/app/app-provider';
import type { MessageKey } from '@/lib/i18n';

/** Selected-state fills: brand -strong shades so white label text passes 4.5:1. */
const STATUS_FILL: Record<SalahStatus, string> = {
  jamaat: 'peer-checked:bg-cerulean-strong peer-checked:border-cerulean-strong',
  alone: 'peer-checked:bg-iris-strong peer-checked:border-iris-strong',
  qaza: 'peer-checked:bg-violet-strong peer-checked:border-violet-strong',
  missed: 'peer-checked:bg-terracotta-strong peer-checked:border-terracotta-strong',
};

export interface ExtraPrayerItem {
  key: string;
  labelKey: MessageKey;
  checked: boolean;
  onToggle: (next: boolean) => void;
}

interface Props {
  prayer: PrayerName;
  status: SalahStatus | undefined;
  time: string | null;
  isCurrent: boolean;
  disabled: boolean;
  extras?: readonly ExtraPrayerItem[];
  onChange: (prayer: PrayerName, status: SalahStatus | null) => void;
}

export const PrayerRow = memo(function PrayerRow({
  prayer,
  status,
  time,
  isCurrent,
  disabled,
  extras,
  onChange,
}: Props) {
  const { t } = useApp();
  const reduce = useReducedMotion();
  const name = `salah-${prayer}`;

  return (
    <motion.fieldset
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className={`grid gap-3 rounded-2xl border bg-surface p-4 shadow-card transition-colors sm:p-5 ${
        isCurrent ? 'border-cerulean' : 'border-border'
      }`}
      disabled={disabled}
    >
      <legend className="sr-only">{t(`prayer.${prayer}`)}</legend>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-lead font-semibold text-fg">
            {t(`prayer.${prayer}`)}
          </span>
          {time ? <span className="text-caption text-fg-muted tabular-nums">{time}</span> : null}
          {isCurrent ? (
            <span aria-hidden className="relative flex size-2">
              <span className="animate-ping absolute inset-0 rounded-pill bg-cerulean opacity-75" />
              <span className="relative size-2 rounded-pill bg-cerulean-strong" />
            </span>
          ) : null}
        </div>
        {status ? (
          <button
            type="button"
            onClick={() => onChange(prayer, null)}
            className="rounded-pill px-2.5 py-1 text-caption text-fg-muted transition-colors hover:bg-surface-subtle hover:text-fg"
          >
            {t('salah.clear')}
            <span className="sr-only"> {t(`prayer.${prayer}`)}</span>
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SALAH_STATUSES.map((s) => (
          <label key={s} className="relative cursor-pointer has-disabled:cursor-not-allowed">
            <input
              type="radio"
              name={name}
              value={s}
              checked={status === s}
              onChange={() => onChange(prayer, s)}
              className="peer sr-only"
            />
            <span
              className={`flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border px-2 py-2 text-caption font-medium text-fg-muted transition-all peer-hover:bg-surface-subtle peer-hover:text-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-checked:text-white peer-checked:shadow-card peer-active:scale-[0.97] ${STATUS_FILL[s]}`}
            >
              {t(`status.${s}`)}
            </span>
          </label>
        ))}
      </div>

      {extras && extras.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
          {extras.map((item) => (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={item.checked}
              onClick={() => item.onToggle(!item.checked)}
              className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-micro font-semibold transition-all duration-200 active:scale-95 ${
                item.checked
                  ? 'border-cerulean-strong/40 bg-cerulean/12 text-cerulean-text'
                  : 'border-border bg-surface-subtle/60 text-fg-muted hover:text-fg'
              }`}
            >
              <span
                aria-hidden
                className={`grid size-4 place-items-center rounded-full border transition-colors ${
                  item.checked
                    ? 'border-cerulean-strong bg-cerulean-strong text-white'
                    : 'border-fg-subtle/50 bg-surface'
                }`}
              >
                {item.checked ? <Check className="size-2.5 stroke-[3]" /> : null}
              </span>
              {t(item.labelKey)}
            </button>
          ))}
        </div>
      ) : null}
    </motion.fieldset>
  );
});
