// Age gate per PRD §8.4 / §13.
// Luxembourg sets the GDPR age threshold at 16, so:
//   <13       → block sign-up (below EU floor)
//   13–15     → sign-up creates a pending account; parental consent required
//   16+       → standard sign-up
//
// We deliberately do not weaken these defaults on the client.

export function computeAge(dob, today = new Date()) {
  if (!(dob instanceof Date) || Number.isNaN(dob.getTime())) return NaN;
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export const MIN_SIGNUP_AGE = 13;
export const PARENTAL_CONSENT_CEILING = 16;

export function ageGateVerdict(age) {
  if (Number.isNaN(age)) return { ok: false, reason: "invalid_dob" };
  if (age < MIN_SIGNUP_AGE) return { ok: false, reason: "under_minimum" };
  if (age < PARENTAL_CONSENT_CEILING)
    return { ok: true, requiresParentalConsent: true };
  return { ok: true, requiresParentalConsent: false };
}
