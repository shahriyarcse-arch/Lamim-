export interface OnboardingStateInput {
  onboardingDone: boolean;
  hasAuth: boolean;
  profileName: string | undefined;
  createdGuest: boolean;
  hadLegacyData: boolean;
}

/**
 * Returning users, signed-in users, named profiles, and migrated legacy users
 * skip onboarding and go straight to the dashboard.
 */
export function isOnboardingComplete(state: OnboardingStateInput): boolean {
  return Boolean(
    state.onboardingDone ||
    state.hasAuth ||
    (state.profileName && state.profileName !== 'Guest') ||
    (!state.createdGuest && state.hadLegacyData),
  );
}
