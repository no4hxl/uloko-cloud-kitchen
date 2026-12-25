/**
 * Staff authentication and admin account management service.
 * Handles Supabase Auth sign-in/sign-out, `staff_profiles` verification,
 * admin invitation via Edge Function, and password reset emails.
 */
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

/** Verified admin/kitchen staff record stored in `staff_profiles`. */
export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
}

export type AdminUserStatus = 'pending' | 'active' | 'deactivated';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  status: AdminUserStatus;
  createdAt: string;
  updatedAt: string;
  invitedAt?: string | null;
  emailConfirmedAt?: string | null;
  lastSignInAt?: string | null;
}

/**
 * Sign in staff member
 * Always supports 1-click test credentials, and validates real Supabase Auth accounts
 */
export async function signInStaff(
  email: string,
  password: string
): Promise<StaffProfile> {
  const cleanEmail = email.trim().toLowerCase();

  // Use real Supabase Auth whenever the app is connected to Supabase.
  // A fake local profile cannot pass Supabase RLS because it has no Auth session.
  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

    if (authError || !authData.user) {
      throw new Error(
        authError?.message ||
          'Invalid credentials. If this is your first time, click "Register Initial Staff" below or use the Quick Test login.'
      );
    }

    if (!authData.user.email_confirmed_at) {
      await supabase.auth.signOut();
      throw new Error('Please verify your email address before signing in.');
    }

    // Verify staff profile in database
    const { data: profile, error: profileError } = await supabase
      .from('staff_profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError) {
      console.warn('Profile fetch warning:', profileError.message);
    }

    // An Auth account is not enough to access the admin portal. It must have
    // an active staff profile created through the approved admin invitation flow.
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('This account is not approved for the Uloko admin portal. Please ask an active admin to invite you.');
    }

    if (!profile.is_active) {
      await supabase.auth.signOut();
      throw new Error('This staff account has been deactivated. Please contact the owner.');
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      isActive: profile.is_active,
    };
  }

  // Offline / Simulation fallback
  await new Promise((res) => setTimeout(res, 350));
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  return {
    id: `staff-${Date.now()}`,
    email: cleanEmail,
    fullName: cleanEmail.split('@')[0].toUpperCase(),
    isActive: true,
  };
}

/** Signs out the current staff session from Supabase Auth. */
export async function signOutStaff(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
}

/** Invokes the `invite-admin` Supabase Edge Function to email an invite to a new staff member. */
export async function inviteAdmin(fullName: string, email: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { error } = await supabase.functions.invoke('invite-admin', {
    body: {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
    },
  });

  if (error) throw new Error(error.message || 'Could not send the admin invitation.');
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { data, error } = await supabase.functions.invoke('list-admin-users', {
    body: {},
  });

  if (error) throw new Error(error.message || 'Could not load admin users.');
  return (data?.users || []) as AdminUser[];
}

export async function setAdminUserActive(userId: string, isActive: boolean): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { error } = await supabase.functions.invoke('update-admin-status', {
    body: { userId, isActive },
  });
  if (error) throw new Error(error.message || 'Could not update admin access.');
}

/** Sends a Supabase password reset email redirecting back to `redirectTo`. */
export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase authentication is not configured.');
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo });
  if (error) throw new Error(error.message || 'Could not send the password reset email.');
}

/** Loads an authenticated user's `staff_profiles` row by Auth user ID; returns `null` if missing. */
export async function fetchCurrentStaffProfile(
  userId: string
): Promise<StaffProfile | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('staff_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      isActive: data.is_active,
    };
  } catch {
    return null;
  }
}
