'use client';

import { julianDayNumber, type DateStr } from '@lamim/core';
import { motion, useReducedMotion } from 'motion/react';
import { memo } from 'react';
import { useApp } from '@/components/app/app-provider';
import { DAILY_AYAT } from '@/lib/daily-ayah';

/** Same ayah all day (by waking date), rotating through the curated set. */
export const AyahCard = memo(function AyahCard({ date }: { date: DateStr }) {
  const { t, lang, locale } = useApp();
  const reduce = useReducedMotion();
  const ayah = DAILY_AYAT[julianDayNumber(date) % DAILY_AYAT.length]!;
  const ref = ayah.ref.replace(/\d+/g, (n) => new Intl.NumberFormat(locale).format(Number(n)));

  return (
    <motion.section
      aria-labelledby="ayah-heading"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.14, ease: [0.4, 0, 0.2, 1] }}
      className="bg-dusk rounded-2xl p-px shadow-card"
    >
      <figure className="grid gap-4 rounded-2xl bg-surface p-6">
        <h2
          id="ayah-heading"
          className="text-caption font-semibold tracking-wide text-fg-muted uppercase"
        >
          {t('home.ayah.title')}
        </h2>
        <blockquote className="grid gap-4">
          <p lang="ar" dir="rtl" className="font-quran text-quran text-fg">
            {ayah.arabic}
          </p>
          <p lang={lang} className="text-body text-fg-muted">
            {lang === 'bn' ? ayah.bn : ayah.en}
          </p>
        </blockquote>
        <figcaption className="text-caption font-semibold text-violet-text">
          {t('home.ayah.source', { ref })}
        </figcaption>
      </figure>
    </motion.section>
  );
});
