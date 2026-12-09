'use client';

import { convertMinor, progressPercent } from '@lamim/core';
import { BarChart3 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { memo, useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { categoryName } from '@/lib/finance-categories';
import { useMoney, type FinanceData } from './use-finance';

interface DayBucket {
  date: string;
  dayLabel: string;
  incomeMinor: number;
  expenseMinor: number;
}

const CATEGORY_COLORS = [
  'bg-terracotta-strong',
  'bg-raspberry-strong',
  'bg-violet-strong',
  'bg-iris-strong',
  'bg-cerulean-strong',
] as const;

/**
 * Animated monthly cashflow bar chart + top spending category breakdown.
 */
export const CashflowChart = memo(function CashflowChart({ data }: { data: FinanceData }) {
  const { t, locale } = useApp();
  const reduce = useReducedMotion();
  const money = useMoney();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const buckets = useMemo<DayBucket[]>(() => {
    const rate = data.fx?.rateMicro ?? null;
    const map = new Map<string, { income: number; expense: number }>();

    for (const tx of data.transactions) {
      if (!tx.date.startsWith(data.month)) continue;
      if (tx.type !== 'income' && tx.type !== 'expense') continue;
      if (tx.currency !== data.currency && !rate) continue;
      const amt = convertMinor(tx.amountMinor, tx.currency, data.currency, rate);
      const prev = map.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') prev.income += amt;
      else prev.expense += amt;
      map.set(tx.date, prev);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, v]) => ({
        date,
        dayLabel: nf.format(Number(date.slice(8, 10))),
        incomeMinor: v.income,
        expenseMinor: v.expense,
      }));
  }, [data.transactions, data.month, data.currency, data.fx, nf]);

  const maxMinor = useMemo(
    () => Math.max(1, ...buckets.map((b) => Math.max(b.incomeMinor, b.expenseMinor))),
    [buckets],
  );
  const activeBucket = buckets.find((b) => b.date === hoveredDate) ?? buckets[buckets.length - 1];
  const topCategories = data.summary.byCategory.slice(0, 5);
  const totalSpent = Math.max(1, data.summary.monthExpenseMinor);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <AnimatedCard labelledBy="chart-heading" delay={0.06} className="grid gap-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-cerulean/10 text-cerulean-text">
              <BarChart3 className="size-4" aria-hidden />
            </span>
            <h2 id="chart-heading" className="text-lead font-semibold text-fg">
              {t('finance.chart.title')}
            </h2>
          </div>
          {activeBucket ? (
            <div className="flex items-center gap-3 text-micro font-semibold tabular-nums">
              <span className="text-cerulean-text">
                +{money(activeBucket.incomeMinor, data.currency)}
              </span>
              <span className="text-terracotta-text">
                −{money(activeBucket.expenseMinor, data.currency)}
              </span>
            </div>
          ) : null}
        </div>

        {buckets.length === 0 ? (
          <p className="py-8 text-center text-caption text-fg-muted">{t('finance.chart.empty')}</p>
        ) : (
          <div className="grid gap-2">
            <div className="flex h-40 items-end gap-2 rounded-xl border border-border/60 bg-surface-subtle/40 px-3 pt-4 pb-2">
              {buckets.map((b, i) => {
                const incPct = Math.max(4, Math.round((b.incomeMinor / maxMinor) * 100));
                const expPct = Math.max(4, Math.round((b.expenseMinor / maxMinor) * 100));
                const isSelected = activeBucket?.date === b.date;
                return (
                  <button
                    key={b.date}
                    type="button"
                    onMouseEnter={() => setHoveredDate(b.date)}
                    onFocus={() => setHoveredDate(b.date)}
                    onClick={() => setHoveredDate(b.date)}
                    className={`group flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-lg px-0.5 py-1 transition-colors ${
                      isSelected ? 'bg-surface shadow-sm' : 'hover:bg-surface/60'
                    }`}
                    aria-label={`${b.date}: +${money(b.incomeMinor, data.currency)} / -${money(b.expenseMinor, data.currency)}`}
                  >
                    <div className="flex h-full w-full max-w-6 items-end justify-center gap-0.5">
                      <motion.span
                        className="w-1/2 rounded-t-sm bg-cerulean-strong"
                        initial={reduce ? false : { height: 0 }}
                        animate={{ height: `${b.incomeMinor > 0 ? incPct : 0}%` }}
                        transition={{ duration: 0.45, delay: i * 0.03, ease: [0.4, 0, 0.2, 1] }}
                      />
                      <motion.span
                        className="w-1/2 rounded-t-sm bg-terracotta-strong"
                        initial={reduce ? false : { height: 0 }}
                        animate={{ height: `${b.expenseMinor > 0 ? expPct : 0}%` }}
                        transition={{
                          duration: 0.45,
                          delay: i * 0.03 + 0.05,
                          ease: [0.4, 0, 0.2, 1],
                        }}
                      />
                    </div>
                    <span className="text-micro font-medium text-fg-muted tabular-nums">
                      {b.dayLabel}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-4 text-micro text-fg-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-cerulean-strong" aria-hidden />
                {t('finance.income')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-terracotta-strong" aria-hidden />
                {t('finance.expense')}
              </span>
            </div>
          </div>
        )}
      </AnimatedCard>

      <AnimatedCard
        labelledBy="breakdown-heading"
        delay={0.1}
        className="grid content-start gap-4 lg:col-span-5"
      >
        <h2 id="breakdown-heading" className="text-lead font-semibold text-fg">
          {t('finance.chart.breakdown')}
        </h2>
        {topCategories.length === 0 ? (
          <p className="py-8 text-center text-caption text-fg-muted">{t('finance.recent.empty')}</p>
        ) : (
          <ul className="grid gap-3">
            {topCategories.map((cat, idx) => {
              const pct = progressPercent(cat.amountMinor, totalSpent);
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!;
              return (
                <li key={cat.categoryId} className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-caption">
                    <span className="truncate font-medium text-fg">
                      {categoryName(cat.categoryId) ?? t('finance.uncategorized')}
                    </span>
                    <span className="shrink-0 font-semibold text-fg tabular-nums">
                      {money(cat.amountMinor, data.currency)}{' '}
                      <span className="text-fg-muted">({nf.format(pct)}%)</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-pill bg-surface-subtle">
                    <motion.div
                      className={`h-full rounded-pill ${color}`}
                      initial={reduce ? false : { width: 0 }}
                      animate={{ width: `${Math.max(4, pct)}%` }}
                      transition={{
                        duration: 0.5,
                        delay: 0.1 + idx * 0.05,
                        ease: [0.4, 0, 0.2, 1],
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </AnimatedCard>
    </div>
  );
});
