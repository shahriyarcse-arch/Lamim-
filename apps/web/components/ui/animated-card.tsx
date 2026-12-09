'use client';

import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

interface AnimatedCardProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  labelledBy?: string;
}

/**
 * Shared animated surface card used across the app.
 * Respects prefers-reduced-motion automatically.
 */
export function AnimatedCard({
  children,
  delay = 0,
  className = '',
  labelledBy,
}: AnimatedCardProps) {
  const reduce = useReducedMotion();

  return (
    <motion.section
      aria-labelledby={labelledBy}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: [0.4, 0, 0.2, 1] }}
      className={`rounded-2xl border border-border bg-surface p-5 shadow-card transition-colors duration-200 sm:p-6 ${className}`}
    >
      {children}
    </motion.section>
  );
}

interface ProgressRingProps {
  /** Progress from 0 to 1. */
  progress: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}

/**
 * Animated circular progress ring with brand celestial gradient.
 */
export function ProgressRing({ progress, size = 64, stroke = 6, children }: ProgressRingProps) {
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, progress));
  const r = (size - stroke) / 2;

  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <defs>
          <linearGradient id="ui-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-terracotta)" />
            <stop offset="45%" stopColor="var(--color-violet)" />
            <stop offset="100%" stopColor="var(--color-cerulean)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-surface-subtle)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ui-ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: clamped }}
          transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
      {children ? <div className="absolute grid place-items-center">{children}</div> : null}
    </div>
  );
}

interface StatTileProps {
  href: string;
  label: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  delay?: number;
  accentClass?: string;
}

/**
 * Interactive animated stat tile linking to a module.
 */
export function StatTile({
  href,
  label,
  value,
  subtitle,
  icon,
  delay = 0,
  accentClass = 'bg-cerulean/10 text-cerulean-text',
}: StatTileProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: [0.4, 0, 0.2, 1] }}
      {...(reduce ? {} : { whileHover: { y: -3 }, whileTap: { scale: 0.98 } })}
    >
      <Link
        href={href}
        className="group grid h-full gap-2 rounded-2xl border border-border bg-surface p-3 shadow-card transition-all duration-200 hover:border-cerulean/40 hover:shadow-raised sm:gap-3 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`grid size-8 place-items-center rounded-xl sm:size-9 ${accentClass}`}>
            {icon}
          </span>
          <ArrowUpRight
            className="hidden size-4 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg sm:block"
            aria-hidden
          />
        </div>
        <div className="grid gap-0.5">
          <p className="truncate text-micro font-medium text-fg-muted sm:text-caption">{label}</p>
          <p className="text-h3 font-bold text-fg tabular-nums sm:text-h2">{value}</p>
          <p className="truncate text-micro text-fg-subtle">{subtitle}</p>
        </div>
      </Link>
    </motion.div>
  );
}
