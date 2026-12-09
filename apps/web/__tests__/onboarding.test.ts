import {
  bootstrap,
  getProfile,
  getSettings,
  LamimDB,
  updateProfile,
  updateSettings,
} from '@lamim/db';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { createT } from '../lib/i18n';
import { extractLastName, isOnboardingComplete } from '../lib/onboarding';

const freshDb = () => new LamimDB('lamim-test', { indexedDB: new IDBFactory(), IDBKeyRange });

describe('onboarding gating', () => {
  it('shows onboarding for a fresh guest with no auth or legacy import', () => {
    expect(
      isOnboardingComplete({
        onboardingDone: false,
        hasAuth: false,
        profileName: 'Guest',
        createdGuest: true,
        hadLegacyData: false,
      }),
    ).toBe(false);
  });

  it('skips onboarding when onboardingDone flag is set', () => {
    expect(
      isOnboardingComplete({
        onboardingDone: true,
        hasAuth: false,
        profileName: 'Guest',
        createdGuest: false,
        hadLegacyData: false,
      }),
    ).toBe(true);
  });

  it('skips onboarding when user is already signed in', () => {
    expect(
      isOnboardingComplete({
        onboardingDone: false,
        hasAuth: true,
        profileName: 'Guest',
        createdGuest: true,
        hadLegacyData: false,
      }),
    ).toBe(true);
  });

  it('skips onboarding when profile already has a custom name', () => {
    expect(
      isOnboardingComplete({
        onboardingDone: false,
        hasAuth: false,
        profileName: 'Abdullah',
        createdGuest: false,
        hadLegacyData: false,
      }),
    ).toBe(true);
  });

  it('skips onboarding for migrated legacy users', () => {
    expect(
      isOnboardingComplete({
        onboardingDone: false,
        hasAuth: false,
        profileName: 'Guest',
        createdGuest: false,
        hadLegacyData: true,
      }),
    ).toBe(true);
  });

  it('persists name, language, and onboardingDone in IndexedDB', async () => {
    const db = freshDb();
    const boot = await bootstrap(db, {
      timeZone: 'Asia/Dhaka',
      import: { readSources: async () => [] },
    });
    expect(boot.createdGuest).toBe(true);

    await updateSettings(db, boot.profileId, { lang: 'bn' });
    await updateProfile(db, boot.profileId, { name: 'Shahriyar' });
    await db.meta.put({ key: 'onboardingDone', value: true });

    const [profile, settings, meta] = await Promise.all([
      getProfile(db, boot.profileId),
      getSettings(db, boot.profileId),
      db.meta.get('onboardingDone'),
    ]);

    expect(profile?.name).toBe('Shahriyar');
    expect(settings?.lang).toBe('bn');
    expect(meta?.value).toBe(true);
    expect(
      isOnboardingComplete({
        onboardingDone: meta?.value === true,
        hasAuth: false,
        profileName: profile?.name,
        createdGuest: false,
        hadLegacyData: false,
      }),
    ).toBe(true);
  });

  it('provides EN and BN onboarding strings', () => {
    const tEn = createT('en');
    const tBn = createT('bn');
    expect(tEn('onboarding.step', { step: 1 })).toContain('1');
    expect(tBn('onboarding.step', { step: 2 })).toContain('২');
    expect(tEn('onboarding.skipLocal')).toBeTruthy();
    expect(tBn('onboarding.skipLocal')).toBeTruthy();
  });

  it('extracts the last name for personalized Salam greeting', () => {
    expect(extractLastName('Guest')).toBeNull();
    expect(extractLastName('   ')).toBeNull();
    expect(extractLastName(undefined)).toBeNull();
    expect(extractLastName('Shahriyar')).toBe('Shahriyar');
    expect(extractLastName('Md. Shahriyar Rahman')).toBe('Rahman');
  });
});
