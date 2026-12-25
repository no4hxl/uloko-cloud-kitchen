import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  StaffProfile,
  signInStaff,
  signOutStaff,
  fetchCurrentStaffProfile,
} from '@/services/authService';

interface AuthContextType {
  staff: StaffProfile | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const LOCAL_STAFF_STORAGE_KEY = 'uloko_staff_session_v1';

/**
 * Authentication context for admin/kitchen staff.
 * Manages session verification against Supabase Auth and the `staff_profiles` table,
 * listens for auth state changes, and exposes `login`, `logout`, and `isAuthenticated`.
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Provides staff authentication state to the component tree.
 * Falls back to localStorage only when Supabase is not configured.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staff, setStaff] = useState<StaffProfile | null>(() => {
    if (isSupabaseConfigured) return null;

    try {
      const stored = localStorage.getItem(LOCAL_STAFF_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSessionVerified, setIsSessionVerified] = useState(!isSupabaseConfigured);

  // Sync Supabase Auth state if configured
  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const profile = await fetchCurrentStaffProfile(session.user.id);
            if (isMounted && profile) {
              setStaff(profile);
              setIsSessionVerified(true);
            } else if (isMounted) {
              setStaff(null);
              setIsSessionVerified(false);
            }
          } else if (isMounted) {
            setStaff(null);
            setIsSessionVerified(false);
            localStorage.removeItem(LOCAL_STAFF_STORAGE_KEY);
          }
        } catch (err) {
          console.error('Session retrieval error:', err);
          if (isMounted) {
            setStaff(null);
            setIsSessionVerified(false);
          }
        }
      }
      if (isMounted) setIsLoading(false);
    }

    checkSession();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(
        async (_event, session) => {
          if (session?.user) {
            const profile = await fetchCurrentStaffProfile(session.user.id);
            if (isMounted && profile) {
              setStaff(profile);
              setIsSessionVerified(true);
            } else if (isMounted) {
              setStaff(null);
              setIsSessionVerified(false);
            }
          } else {
            if (isMounted) {
              setStaff(null);
              setIsSessionVerified(false);
              localStorage.removeItem(LOCAL_STAFF_STORAGE_KEY);
            }
          }
        }
      );

      return () => {
        isMounted = false;
        listener.subscription.unsubscribe();
      };
    } else {
      setIsLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  /** Authenticates a staff member with email/password and updates context state. */
  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const profile = await signInStaff(email, pass);
      setStaff(profile);
      setIsSessionVerified(true);
      if (!isSupabaseConfigured) {
        localStorage.setItem(LOCAL_STAFF_STORAGE_KEY, JSON.stringify(profile));
      }
    } finally {
      setIsLoading(false);
    }
  };

  /** Signs out the current staff member and clears local session state. */
  const logout = async () => {
    setIsLoading(true);
    try {
      await signOutStaff();
      setStaff(null);
      setIsSessionVerified(false);
      localStorage.removeItem(LOCAL_STAFF_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        staff,
        isLoading,
        login,
        logout,
        isAuthenticated: Boolean(staff && staff.isActive && isSessionVerified),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/** Hook to access staff auth state and `login`/`logout` actions. Must be used inside `AuthProvider`. */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
