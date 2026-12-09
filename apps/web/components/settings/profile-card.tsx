'use client';

import { updateProfile, type Gender, type Profile } from '@lamim/db';
import { Check, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import { useApp } from '@/components/app/app-provider';
import { AnimatedCard } from '@/components/ui/animated-card';
import { Segmented } from './segmented';

type GenderChoice = Gender | 'none';

export function ProfileCard({ profile }: { profile: Profile }) {
  const { db, profileId, t } = useApp();
  const reduce = useReducedMotion();
  const nameId = useId();
  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<GenderChoice>(
    profile.gender === 'male' || profile.gender === 'female' ? profile.gender : 'none',
  );
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setName(profile.name);
    setGender(profile.gender === 'male' || profile.gender === 'female' ? profile.gender : 'none');
  }, [profile.name, profile.gender]);

  const save = () => {
    updateProfile(db, profileId, { name, gender: gender === 'none' ? null : gender })
      .then(() => setStatus({ ok: true, text: t('profile.saved') }))
      .catch(() => setStatus({ ok: false, text: t('profile.error') }));
  };

  return (
    <AnimatedCard labelledBy="profile-heading" delay={0.04} className="grid gap-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-xl bg-cerulean/10 text-cerulean-text">
          <User className="size-4" aria-hidden />
        </span>
        <h2 id="profile-heading" className="text-lead font-semibold text-fg">
          {t('profile.details')}
        </h2>
      </div>

      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="grid gap-1.5">
          <label htmlFor={nameId} className="text-caption font-semibold text-fg">
            {t('profile.name')}
          </label>
          <input
            id={nameId}
            value={name}
            maxLength={60}
            required
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value);
              setStatus(null);
            }}
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-body text-fg focus:outline-2 focus:outline-focus"
          />
        </div>

        <Segmented<GenderChoice>
          legend={t('profile.gender')}
          value={gender}
          onChange={(v) => {
            setGender(v);
            setStatus(null);
          }}
          options={[
            { value: 'male', label: t('profile.gender.male') },
            { value: 'female', label: t('profile.gender.female') },
            { value: 'none', label: t('profile.gender.none') },
          ]}
        />

        <div className="flex flex-wrap items-center gap-4">
          <motion.button
            type="submit"
            {...(reduce ? {} : { whileTap: { scale: 0.96 } })}
            className="inline-flex items-center gap-1.5 rounded-pill bg-cerulean-strong px-6 py-2.5 text-caption font-semibold text-white shadow-card transition-[filter] hover:brightness-110"
          >
            {status?.ok ? <Check className="size-3.5" aria-hidden /> : null}
            {t('profile.save')}
          </motion.button>
          {status ? (
            <p
              role={status.ok ? 'status' : 'alert'}
              className={`text-caption font-medium ${status.ok ? 'text-cerulean-text' : 'text-terracotta-text'}`}
            >
              {status.text}
            </p>
          ) : null}
        </div>
      </form>
    </AnimatedCard>
  );
}
