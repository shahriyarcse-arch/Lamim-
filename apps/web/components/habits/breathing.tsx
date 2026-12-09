'use client';

import { BREATHING_478, breathingStateAt, type BreathPhase } from '@lamim/core';
import { Play, Square, Wind } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';

const SIZE = 236;
const STROKE = 10;
const R = (SIZE - STROKE) / 2;

const HAPTICS: Record<BreathPhase, number | number[]> = {
  inhale: 40,
  hold: [20, 80, 20],
  exhale: 60,
};

function vibrate(pattern: number | number[]) {
  try {
    if ('vibrate' in navigator && (navigator.userActivation?.hasBeenActive ?? true))
      navigator.vibrate(pattern);
  } catch {
    /* unsupported */
  }
}

interface Shown {
  phase: BreathPhase;
  index: number;
  cycle: number;
  secondsLeft: number;
}

/**
 * 4-7-8 breathing. Stops cleanly after 1 full round (Inhale -> Hold -> Exhale)
 * instead of looping indefinitely, incrementing the completed-rounds counter.
 */
export function BreathingCircle() {
  const { t, locale } = useApp();
  const reduce = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [completedRounds, setCompletedRounds] = useState(0);
  const nf = new Intl.NumberFormat(locale);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    let prev: Shown | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const s = breathingStateAt(performance.now() - start);
      if (s.cycle >= 1) {
        // 1 full round completed — stop automatically.
        vibrate([40, 60, 40]);
        setCompletedRounds((r) => r + 1);
        setRunning(false);
        setShown(null);
        return;
      }
      const next: Shown = {
        phase: s.phase,
        index: s.index,
        cycle: s.cycle,
        secondsLeft: Math.ceil(s.phaseRemainingMs / 1000),
      };
      if (!prev || prev.index !== next.index) vibrate(HAPTICS[next.phase]);
      prev = next;
      setShown(next);
      timer = setTimeout(tick, (s.phaseRemainingMs % 1000 || 1000) + 5);
    };
    tick();
    return () => clearTimeout(timer);
  }, [running]);

  const stop = () => {
    setRunning(false);
    setShown(null);
  };

  const phase = shown?.phase ?? null;
  const step = phase ? BREATHING_478.find((s) => s.phase === phase)! : null;
  const scale = reduce ? 1 : phase === 'inhale' || phase === 'hold' ? 1 : 0.62;
  const duration = reduce || !step ? 0 : phase === 'hold' ? 0 : step.ms / 1000;

  return (
    <AnimatedCard
      labelledBy="breath-heading"
      delay={0.08}
      className="grid justify-items-center gap-5"
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="breath-heading" className="text-lead font-semibold text-fg">
            {t('breath.title')}
          </h2>
          <p className="text-caption text-fg-muted">{t('breath.body')}</p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-iris/10 text-iris-text">
          <Wind className="size-4.5" aria-hidden />
        </span>
      </div>

      <div className="relative grid place-items-center" style={{ width: SIZE, height: SIZE }}>
        <motion.div
          aria-hidden
          className="bg-celestial absolute inset-6 rounded-full opacity-25 blur-xl"
          initial={false}
          animate={{ scale: running ? scale : 0.62 }}
          transition={{ duration, ease: [0.4, 0, 0.2, 1] }}
        />
        <motion.div
          aria-hidden
          className="bg-dawn absolute inset-6 rounded-full opacity-35"
          initial={false}
          animate={{ scale: running ? scale : 0.62 }}
          transition={{ duration, ease: [0.4, 0, 0.2, 1] }}
          data-testid="breath-orb"
        />
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden
          className="relative -rotate-90"
        >
          <defs>
            <linearGradient id="breath-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--color-iris)" />
              <stop offset="50%" stopColor="var(--color-azure)" />
              <stop offset="100%" stopColor="var(--color-cerulean)" />
            </linearGradient>
          </defs>
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke="var(--color-surface-subtle)"
            strokeWidth={STROKE}
          />
          {shown && step ? (
            <motion.circle
              key={`${shown.cycle}-${shown.index}`}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="url(#breath-ring)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: step.ms / 1000, ease: 'linear' }}
            />
          ) : null}
        </svg>
        <div className="absolute grid justify-items-center gap-1" aria-live="polite" aria-atomic>
          <span className="text-h3 font-semibold text-fg" data-testid="breath-phase">
            {phase ? t(`breath.${phase}`) : t('breath.ready')}
          </span>
          {shown ? (
            <span className="text-display leading-none font-bold text-fg tabular-nums" aria-hidden>
              {nf.format(shown.secondsLeft)}
            </span>
          ) : null}
        </div>
      </div>

      <p className="text-caption font-medium text-fg-muted" data-testid="breath-cycles">
        {t('breath.cycles', { count: completedRounds })}
      </p>
      <motion.button
        type="button"
        onClick={() => (running ? stop() : setRunning(true))}
        {...(reduce ? {} : { whileTap: { scale: 0.96 } })}
        className={`inline-flex items-center gap-2 rounded-pill px-8 py-2.5 text-caption font-semibold transition-all ${
          running
            ? 'border border-border bg-surface-subtle text-fg hover:bg-surface'
            : 'bg-iris-strong text-white shadow-card hover:brightness-110'
        }`}
      >
        {running ? (
          <>
            <Square className="size-3.5 fill-current" aria-hidden />
            {t('breath.stop')}
          </>
        ) : (
          <>
            <Play className="size-3.5 fill-current" aria-hidden />
            {t('breath.start')}
          </>
        )}
      </motion.button>
    </AnimatedCard>
  );
}
