import { ageOn, ageStatus, cloudAllowed } from '../age';
import { hasFeature } from '../entitlements';
import { annualSavingsPct, shouldShowPostWorkoutPaywall } from '../paywall';
import { planReminders, preferredHour } from '../reminders';
import { session } from './helpers';

describe('paywall', () => {
  it('annual plan saves ~45%', () => {
    expect(annualSavingsPct()).toBe(45);
  });
  it('shows once after the 3rd workout, never to premium users', () => {
    const base = { alreadyShown: false, isPremium: false };
    expect(shouldShowPostWorkoutPaywall({ ...base, completedWorkouts: 2 })).toBe(false);
    expect(shouldShowPostWorkoutPaywall({ ...base, completedWorkouts: 3 })).toBe(true);
    expect(shouldShowPostWorkoutPaywall({ ...base, completedWorkouts: 3, alreadyShown: true })).toBe(false);
    expect(shouldShowPostWorkoutPaywall({ ...base, completedWorkouts: 5, isPremium: true })).toBe(false);
  });
});

describe('entitlements', () => {
  it('coach includes premium; premium does not include coach mode', () => {
    expect(hasFeature([], 'aiCoach')).toBe(false);
    expect(hasFeature(['premium'], 'aiCoach')).toBe(true);
    expect(hasFeature(['premium'], 'coachMode')).toBe(false);
    expect(hasFeature(['coach'], 'programs')).toBe(true);
    expect(hasFeature(['coach'], 'coachMode')).toBe(true);
  });
});

describe('age gate', () => {
  const now = new Date('2026-12-06T12:00:00');
  it('computes age around birthdays', () => {
    expect(ageOn('2010-12-06', now)).toBe(16);
    expect(ageOn('2010-12-07', now)).toBe(15);
    expect(ageOn('2010-02-30', now)).toBeNull();
    expect(ageOn('2030-01-01', now)).toBeNull();
  });
  it('classifies users and gates the cloud', () => {
    expect(ageStatus('2016-01-01', now)).toBe('tooYoung');
    expect(ageStatus('2012-01-01', now)).toBe('needsConsent');
    expect(ageStatus('1990-01-01', now)).toBe('adult');
    expect(cloudAllowed('needsConsent', 'pending')).toBe(false);
    expect(cloudAllowed('needsConsent', 'granted')).toBe(true);
    expect(cloudAllowed('adult', 'not_required')).toBe(true);
  });
});

describe('reminders', () => {
  const now = new Date('2026-12-06T12:00:00');
  it('learns the preferred hour from history', () => {
    const s = [19, 19, 20, 19].map((h, i) => session(`2026-12-0${i + 1}T${h}:00:00`, []));
    expect(preferredHour(s)).toBe(18);
    expect(preferredHour([])).toBe(18);
  });
  it('skips today when already trained and respects the off switch', () => {
    const today = session('2026-12-06T09:00:00', []);
    const prefs = { enabled: true, weeklySummary: true, hour: 17 };
    const plan = planReminders([today], prefs, now, 2);
    expect(plan).toHaveLength(6);
    expect(plan[0].date.getDate()).toBe(7);
    expect(plan[0].kind).toBe('streak');
    expect(planReminders([], prefs, now, 0)[0].date.getDate()).toBe(6);
    expect(planReminders([], { ...prefs, enabled: false }, now, 0)).toEqual([]);
  });
});
