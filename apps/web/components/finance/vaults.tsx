'use client';

import { convertMinor, progressPercent, type DateStr } from '@lamim/core';
import { createVault, deleteVault, depositToVault, withdrawFromVault, type Vault } from '@lamim/db';
import { PiggyBank, Trash2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useId, useRef, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { inputClass, MoneyField, parseAmount, primaryButton, secondaryButton } from './money-field';
import { financeErrorMessage, useMoney, type FinanceData } from './use-finance';

export function Vaults({ data, today }: { data: FinanceData; today: DateStr }) {
  const { db, profileId, t } = useApp();
  const nameId = useId();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    const targetMinor = parseAmount(target, data.currency);
    if (!name.trim() || targetMinor === null) return setError(t('finance.err.invalid'));
    createVault(db, { profileId, name, targetMinor, currency: data.currency })
      .then(() => {
        setName('');
        setTarget('');
        setError(null);
      })
      .catch((e: unknown) => setError(financeErrorMessage(e, t)));
  };

  return (
    <AnimatedCard labelledBy="vaults-heading" delay={0.12} className="grid gap-4">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-xl bg-iris/10 text-iris-text">
          <PiggyBank className="size-4" aria-hidden />
        </span>
        <h2 id="vaults-heading" className="text-lead font-semibold text-fg">
          {t('finance.vaults.title')}
        </h2>
      </div>
      {data.vaults.length === 0 ? (
        <p className="text-caption text-fg-muted">{t('finance.vaults.empty')}</p>
      ) : null}
      <ul className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1">
        {data.vaults.map((v) => (
          <div key={v.id} className="min-w-[85%] shrink-0 snap-start sm:min-w-[320px]">
            <VaultRow vault={v} data={data} today={today} />
          </div>
        ))}
      </ul>
      <form
        className="grid gap-2 border-t border-border pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <div className="grid gap-1">
          <label htmlFor={nameId} className="text-caption font-medium text-fg-muted">
            {t('finance.vaults.name')}
          </label>
          <input
            id={nameId}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <MoneyField
          label={t('finance.vaults.target')}
          value={target}
          onChange={setTarget}
          currency={data.currency}
          required
        />
        <button type="submit" className={primaryButton}>
          {t('finance.vaults.create')}
        </button>
      </form>
      {error ? (
        <p role="alert" className="text-caption text-terracotta-text">
          {error}
        </p>
      ) : null}
    </AnimatedCard>
  );
}

function VaultRow({ vault, data, today }: { vault: Vault; data: FinanceData; today: DateStr }) {
  const { db, profileId, t } = useApp();
  const reduce = useReducedMotion();
  const money = useMoney();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const pct = progressPercent(vault.savedMinor, vault.targetMinor);
  const rate = data.fx?.rateMicro ?? null;
  const show = (minor: number) =>
    vault.currency === data.currency || rate
      ? money(convertMinor(minor, vault.currency, data.currency, rate), data.currency)
      : money(minor, vault.currency);

  const move = async (direction: 'deposit' | 'withdraw') => {
    const amountMinor = parseAmount(amount, data.currency);
    if (amountMinor === null) return setError(t('finance.err.amount'));
    setBusy(true);
    try {
      const input = {
        profileId,
        vaultId: vault.id,
        amountMinor,
        currency: data.currency,
        fxRateMicro: rate,
        date: today,
      };
      await (direction === 'deposit' ? depositToVault(db, input) : withdrawFromVault(db, input));
      setAmount('');
      setError(null);
    } catch (e) {
      setError(financeErrorMessage(e, t));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      clearTimeout(deleteTimer.current);
      deleteTimer.current = setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setBusy(true);
    deleteVault(db, profileId, vault.id)
      .catch((e: unknown) => setError(financeErrorMessage(e, t)))
      .finally(() => setBusy(false));
  };

  return (
    <li
      className="grid gap-3 rounded-xl border border-border bg-surface-subtle/30 p-4"
      data-testid="vault"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-body font-semibold text-fg">{vault.name}</h3>
          <span className="text-caption font-bold text-cerulean-text tabular-nums">{pct}%</span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-micro font-semibold transition-colors ${
            confirmDelete
              ? 'bg-terracotta-strong text-white'
              : 'border border-border text-fg-muted hover:bg-surface-subtle hover:text-terracotta-text'
          }`}
        >
          <Trash2 className="size-3" aria-hidden />
          {confirmDelete ? t('finance.vaults.deleteConfirm') : t('finance.vaults.delete')}
        </button>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={vault.name}
        className="h-2.5 overflow-hidden rounded-pill bg-surface-subtle"
      >
        <motion.div
          className="bg-celestial h-full rounded-pill"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
      <p className="text-caption text-fg-muted">
        {pct >= 100
          ? t('finance.vaults.complete')
          : t('finance.vaults.progress', {
              saved: show(vault.savedMinor),
              target: show(vault.targetMinor),
              pct,
            })}
      </p>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <MoneyField
          label={t('finance.amount')}
          value={amount}
          onChange={setAmount}
          currency={data.currency}
        />
        <button
          type="button"
          disabled={busy}
          className={primaryButton}
          onClick={() => void move('deposit')}
        >
          {t('finance.vaults.deposit')}
        </button>
        <button
          type="button"
          disabled={busy || vault.savedMinor === 0}
          className={secondaryButton}
          onClick={() => void move('withdraw')}
        >
          {t('finance.vaults.withdraw')}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-caption text-terracotta-text">
          {error}
        </p>
      ) : null}
    </li>
  );
}
