'use client';

import { cashSign, convertMinor } from '@lamim/core';
import { deleteEntry } from '@lamim/db';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Trash2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { categoryName } from '@/lib/finance-categories';
import { financeErrorMessage, useMoney, type FinanceData } from './use-finance';

const VISIBLE = 30;

export function EntryList({ data }: { data: FinanceData }) {
  const { db, profileId, t, locale } = useApp();
  const reduce = useReducedMotion();
  const money = useMoney();
  const [error, setError] = useState<string | null>(null);
  const dateFmt = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    [locale],
  );
  const entries = data.transactions.filter((tx) => tx.date.startsWith(data.month));

  return (
    <AnimatedCard labelledBy="entries-heading" delay={0.1} className="grid content-start gap-4">
      <h2 id="entries-heading" className="text-lead font-semibold text-fg">
        {t('finance.recent')}
      </h2>
      {error ? (
        <p role="alert" className="text-caption text-terracotta-text">
          {error}
        </p>
      ) : null}
      {entries.length === 0 ? (
        <p className="text-caption text-fg-muted">{t('finance.recent.empty')}</p>
      ) : (
        <ul className="grid divide-y divide-border/70">
          <AnimatePresence initial={false}>
            {entries.slice(0, VISIBLE).map((tx) => {
              const name =
                tx.type === 'transfer'
                  ? `${t('finance.vaultDeposit')} · ${tx.description}`
                  : tx.type === 'withdrawal'
                    ? `${t('finance.vaultWithdrawal')} · ${tx.description}`
                    : tx.description ||
                      (tx.type === 'income'
                        ? t('finance.income')
                        : (categoryName(tx.categoryId) ?? t('finance.uncategorized')));
              const sign = cashSign(tx.type);
              const canConvert = tx.currency === data.currency || data.fx;
              const shown = canConvert
                ? money(
                    convertMinor(
                      tx.amountMinor,
                      tx.currency,
                      data.currency,
                      data.fx?.rateMicro ?? null,
                    ),
                    data.currency,
                  )
                : money(tx.amountMinor, tx.currency);
              const deletable = tx.type === 'income' || tx.type === 'expense';
              const isVault = tx.type === 'transfer' || tx.type === 'withdrawal';

              return (
                <motion.li
                  key={tx.id}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  {...(reduce ? {} : { exit: { opacity: 0, height: 0 } })}
                  transition={{ duration: 0.2 }}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-xl ${
                        isVault
                          ? 'bg-iris/10 text-iris-text'
                          : sign > 0
                            ? 'bg-cerulean/10 text-cerulean-text'
                            : 'bg-terracotta/10 text-terracotta-text'
                      }`}
                    >
                      {isVault ? (
                        <ArrowLeftRight className="size-4" aria-hidden />
                      ) : sign > 0 ? (
                        <ArrowDownLeft className="size-4" aria-hidden />
                      ) : (
                        <ArrowUpRight className="size-4" aria-hidden />
                      )}
                    </span>
                    <div className="grid min-w-0">
                      <span className="truncate text-body font-medium text-fg">{name}</span>
                      <span className="text-caption text-fg-muted">
                        {dateFmt.format(Date.parse(`${tx.date}T12:00:00Z`))}
                        {tx.type === 'expense' && tx.description
                          ? ` · ${categoryName(tx.categoryId) ?? ''}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-body font-semibold tabular-nums ${
                        sign > 0 ? 'text-cerulean-text' : 'text-fg'
                      }`}
                    >
                      {sign > 0 ? '+' : '−'}
                      {shown}
                    </span>
                    {deletable ? (
                      <button
                        type="button"
                        aria-label={t('finance.deleteLabel', { name, amount: shown })}
                        onClick={() =>
                          deleteEntry(db, profileId, tx.id).catch((e: unknown) =>
                            setError(financeErrorMessage(e, t)),
                          )
                        }
                        className="grid size-8 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-surface-subtle hover:text-terracotta-text"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    ) : (
                      <span className="size-8" aria-hidden />
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </AnimatedCard>
  );
}
