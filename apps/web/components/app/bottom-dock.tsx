'use client';

import { Home, MoonStar, ShieldCheck, Sparkles, User, Wallet } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType } from 'react';
import type { MessageKey } from '@/lib/i18n';
import { useApp } from './app-provider';

interface DockItem {
  href: string;
  label: MessageKey;
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const ITEMS: readonly DockItem[] = [
  { href: '/app/home', label: 'nav.home', Icon: Home },
  { href: '/app/salah', label: 'nav.salah', Icon: MoonStar },
  { href: '/app/dhikr', label: 'nav.dhikr', Icon: Sparkles },
  { href: '/app/finance', label: 'nav.finance', Icon: Wallet },
  { href: '/app/habits', label: 'nav.habits', Icon: ShieldCheck },
  { href: '/app/profile', label: 'nav.profile', Icon: User },
];

export function BottomDock() {
  const pathname = usePathname();
  const { t } = useApp();
  const reduce = useReducedMotion();

  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-(--z-dock) px-3 pb-[max(--spacing(2),env(safe-area-inset-bottom))]"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-6 gap-1 rounded-2xl border border-border bg-surface/90 p-1.5 shadow-raised backdrop-blur-xl">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`relative grid min-h-12 place-items-center gap-0.5 rounded-xl px-1 py-1 text-micro font-medium transition-colors duration-200 active:scale-95 ${
                  active ? 'text-fg' : 'text-fg-muted hover:bg-surface-subtle hover:text-fg'
                }`}
              >
                {active ? (
                  <motion.span
                    {...(reduce ? {} : { layoutId: 'dock-active-pill' })}
                    aria-hidden
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="bg-celestial absolute inset-x-2.5 top-0 h-0.5 rounded-pill"
                  />
                ) : null}
                <Icon className="size-4.5" aria-hidden />
                <span className="truncate">{t(label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
