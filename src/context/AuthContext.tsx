import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storageAdapter } from '../storage/localAdapter';
import type { CurrencyCode, SignInInput, SignUpInput, UserProfile } from '../types/models';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signUp: (input: SignUpInput) => Promise<UserProfile>;
  signIn: (input: SignInInput) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  updateProfile: (patch: { displayName?: string; defaultCurrency?: CurrencyCode }) => Promise<UserProfile>;
  deleteAccountAndData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    storageAdapter
      .getCurrentUser()
      .then((profile) => {
        if (mounted) setUser(profile);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const profile = await storageAdapter.signUp(input);
    setUser(profile);
    return profile;
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const profile = await storageAdapter.signIn(input);
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    await storageAdapter.signOut();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: { displayName?: string; defaultCurrency?: CurrencyCode }) => {
      if (!user) throw new Error('Not signed in.');
      const updated = await storageAdapter.updateUserProfile(user.id, patch);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const deleteAccountAndData = useCallback(async () => {
    if (!user) return;
    await storageAdapter.deleteAccountAndData(user.id);
    setUser(null);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
        deleteAccountAndData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
