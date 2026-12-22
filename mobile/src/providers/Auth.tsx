import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session as AuthSession, User } from '@supabase/supabase-js';
import { ageStatus, cloudAllowed, type AgeStatus, type ConsentStatus } from '@/domain/age';
import { supabase } from '@/lib/supabase';
import { toRow } from '@/lib/sessionRows';
import { AUTH_CALLBACK_URL } from '@/lib/authLink';
import { useApp } from './AppState';

/**
 * Authentication (Supabase).
 *
 * - No account is needed for the free features (guest, local-only).
 * - When a guest buys a subscription or uses an online feature we create an
 *   *anonymous* Supabase user, so nobody is forced to register to pay. The user can
 *   later attach an email + password to keep the account across devices.
 * - The birth date chosen at onboarding is copied to the profile; the database then
 *   decides whether parental consent is required (profiles_guard trigger).
 */

export interface Profile {
  display_name: string | null;
  birth_date: string | null;
  consent_status: ConsentStatus;
  parent_email: string | null;
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  isAnonymous: boolean;
  profile: Profile | null;
  ageStatus: AgeStatus;
  consent: ConsentStatus;
  /** Can personal data go to the cloud (sync, AI coach, coach link, purchases)? */
  cloudOk: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  /** Attach email + password to an anonymous account. */
  linkEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Returns a user, creating an anonymous one if needed. */
  ensureUser: () => Promise<User>;
  /** Reload the profile (of `u`, or of the signed-in user). */
  refreshProfile: (u?: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { settings, ready, data, clearAccountData } = useApp();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;

  /**
   * Load a user's profile. The first time, copy the onboarding birth date to it; the
   * database then decides whether parental consent is needed. Takes the user explicitly,
   * because right after an anonymous sign-in the new user is not in state yet.
   */
  const loadProfile = useCallback(
    async (u: User | null): Promise<Profile | null> => {
      if (!supabase || !u) {
        setProfile(null);
        return null;
      }
      const { data } = await supabase
        .from('profiles')
        .select('display_name, birth_date, consent_status, parent_email')
        .eq('id', u.id)
        .maybeSingle();
      let p = (data as Profile | null) ?? null;
      if (p && !p.birth_date && settings.birthDate) {
        const { data: updated } = await supabase
          .from('profiles')
          .update({ birth_date: settings.birthDate, locale: settings.locale })
          .eq('id', u.id)
          .select('display_name, birth_date, consent_status, parent_email')
          .maybeSingle();
        if (updated) p = updated as Profile;
      }
      setProfile(p);
      return p;
    },
    [settings.birthDate, settings.locale],
  );

  const refreshProfile = useCallback(
    async (u?: User) => {
      await loadProfile(u ?? user);
    },
    [loadProfile, user],
  );

  useEffect(() => {
    if (ready) refreshProfile();
  }, [ready, refreshProfile]);

  const status: AgeStatus = settings.birthDate ? ageStatus(settings.birthDate, new Date()) : 'invalid';
  // With a server, the profile is the source of truth. Without one, a parent can approve on the
  // device (consent screen), which only matters for features that work offline.
  const consent: ConsentStatus =
    profile?.consent_status ??
    (status !== 'needsConsent' ? 'not_required' : !supabase && settings.parentConsent ? 'granted' : 'pending');

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('not_configured');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('not_configured');
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { locale: settings.locale }, emailRedirectTo: AUTH_CALLBACK_URL },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    [settings.locale],
  );

  const linkEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('not_configured');
    const { error } = await supabase.auth.updateUser({ email: email.trim(), password }, { emailRedirectTo: AUTH_CALLBACK_URL });
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('not_configured');
    // The email's link opens the app's "new password" screen (src/app/auth-callback.tsx).
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: AUTH_CALLBACK_URL });
    if (error) throw error;
  }, []);

  /**
   * Sign out and remove this account's training data from the device, so the next person
   * to sign in neither sees it nor uploads it to their own account. Unsent sessions get one
   * last upload first (the database refuses it when sync is not allowed).
   */
  const signOut = useCallback(async () => {
    if (!supabase) return;
    const pending = data.sessions.filter((s) => !s.synced);
    if (user && pending.length) {
      // Best effort, and never more than a few seconds: a bad network must not block sign-out.
      const upload = supabase
        .from('sessions')
        .upsert(pending.map((s) => toRow(s, user.id)))
        .then(
          () => undefined,
          () => undefined,
        );
      await Promise.race([upload, new Promise((resolve) => setTimeout(resolve, 5000))]);
    }
    await supabase.auth.signOut();
    clearAccountData();
    setProfile(null);
  }, [data.sessions, user, clearAccountData]);

  const ensureUser = useCallback(async (): Promise<User> => {
    if (!supabase) throw new Error('not_configured');
    if (user) return user;
    const { data, error } = await supabase.auth.signInAnonymously({ options: { data: { locale: settings.locale } } });
    if (error || !data.user) throw error ?? new Error('anonymous_sign_in_failed');
    // Before any server call that checks the age gate (consent request, join a coach, purchase).
    await loadProfile(data.user);
    return data.user;
  }, [user, settings.locale, loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: Boolean(supabase),
      loading,
      user,
      isAnonymous: Boolean(user?.is_anonymous),
      profile,
      ageStatus: status,
      consent,
      cloudOk: cloudAllowed(status, consent),
      signIn,
      signUp,
      linkEmail,
      resetPassword,
      signOut,
      ensureUser,
      refreshProfile,
    }),
    [loading, user, profile, status, consent, signIn, signUp, linkEmail, resetPassword, signOut, ensureUser, refreshProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
