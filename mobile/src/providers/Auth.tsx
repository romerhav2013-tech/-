import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session as AuthSession, User } from '@supabase/supabase-js';
import { ageStatus, cloudAllowed, type AgeStatus, type ConsentStatus } from '@/domain/age';
import { supabase } from '@/lib/supabase';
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
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { settings, ready } = useApp();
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

  const refreshProfile = useCallback(async () => {
    if (!supabase || !user) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('display_name, birth_date, consent_status, parent_email')
      .eq('id', user.id)
      .maybeSingle();
    let p = (data as Profile | null) ?? null;
    // Copy the onboarding birth date to the profile the first time.
    if (p && !p.birth_date && settings.birthDate) {
      const { data: updated } = await supabase
        .from('profiles')
        .update({ birth_date: settings.birthDate, locale: settings.locale })
        .eq('id', user.id)
        .select('display_name, birth_date, consent_status, parent_email')
        .maybeSingle();
      if (updated) p = updated as Profile;
    }
    setProfile(p);
  }, [user, settings.birthDate, settings.locale]);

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
        options: { data: { locale: settings.locale }, emailRedirectTo: 'ttcoach://auth-callback' },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    [settings.locale],
  );

  const linkEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('not_configured');
    const { error } = await supabase.auth.updateUser({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('not_configured');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const ensureUser = useCallback(async (): Promise<User> => {
    if (!supabase) throw new Error('not_configured');
    if (user) return user;
    const { data, error } = await supabase.auth.signInAnonymously({ options: { data: { locale: settings.locale } } });
    if (error || !data.user) throw error ?? new Error('anonymous_sign_in_failed');
    return data.user;
  }, [user, settings.locale]);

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
