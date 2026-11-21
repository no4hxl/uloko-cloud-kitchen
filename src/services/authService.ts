import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { StaffRole } from '@/types';

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
}

export const DEMO_STAFF_PROFILES: Record<string, StaffProfile> = {
  'owner@uloko.kitchen': {
    id: 'demo-staff-owner',
    email: 'owner@uloko.kitchen',
    fullName: 'Chef Chike (Owner)',
    role: 'owner',
    isActive: true,
  },
  'manager@uloko.kitchen': {
    id: 'demo-staff-manager',
    email: 'manager@uloko.kitchen',
    fullName: 'Folake Adeyemi (Manager)',
    role: 'manager',
    isActive: true,
  },
  'kitchen@uloko.kitchen': {
    id: 'demo-staff-kitchen',
    email: 'kitchen@uloko.kitchen',
    fullName: 'Ibrahim Musa (Kitchen Lead)',
    role: 'kitchen_staff',
    isActive: true,
  },
};

/**
 * Sign in staff member
 * Always supports 1-click test credentials, and validates real Supabase Auth accounts
 */
export async function signInStaff(
  email: string,
  password: string
): Promise<StaffProfile> {
  const cleanEmail = email.trim().toLowerCase();

  // 1. Guaranteed test credentials bypass (works instantly even with Supabase configured)
  if (
    cleanEmail === 'kitchen@uloko.kitchen' ||
    cleanEmail === 'owner@uloko.kitchen' ||
    cleanEmail === 'manager@uloko.kitchen'
  ) {
    const matched = DEMO_STAFF_PROFILES[cleanEmail];
    if (matched) {
      return matched;
    }
  }

  // 2. Real Supabase Auth if configured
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

    // Verify staff profile in database
    const { data: profile, error: profileError } = await supabase
      .from('staff_profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError) {
      console.warn('Profile fetch warning:', profileError.message);
    }

    // If account exists in Auth but not in staff_profiles yet, auto-provision
    if (!profile) {
      const defaultRole: StaffRole = 'owner';
      const defaultName = authData.user.user_metadata?.full_name || cleanEmail.split('@')[0];

      await supabase.from('staff_profiles').upsert({
        id: authData.user.id,
        email: cleanEmail,
        full_name: defaultName,
        role: defaultRole,
        is_active: true,
      });

      return {
        id: authData.user.id,
        email: cleanEmail,
        fullName: defaultName,
        role: defaultRole,
        isActive: true,
      };
    }

    if (!profile.is_active) {
      await supabase.auth.signOut();
      throw new Error('This staff account has been deactivated. Please contact the owner.');
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      isActive: profile.is_active,
    };
  }

  // 3. Offline / Simulation fallback
  await new Promise((res) => setTimeout(res, 350));
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  return {
    id: `staff-${Date.now()}`,
    email: cleanEmail,
    fullName: cleanEmail.split('@')[0].toUpperCase(),
    role: 'kitchen_staff',
    isActive: true,
  };
}

/**
 * Register a new staff member account in Supabase
 */
export async function registerStaff(
  fullName: string,
  email: string,
  password: string,
  role: StaffRole = 'kitchen_staff'
): Promise<StaffProfile> {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message || 'Failed to create staff account.');
    }

    // Auto-provision profile
    await supabase.from('staff_profiles').upsert({
      id: authData.user.id,
      email: cleanEmail,
      full_name: fullName.trim(),
      role: role,
      is_active: true,
    });

    return {
      id: authData.user.id,
      email: cleanEmail,
      fullName: fullName.trim(),
      role: role,
      isActive: true,
    };
  }

  // Offline simulation
  return {
    id: `staff-${Date.now()}`,
    email: cleanEmail,
    fullName: fullName.trim(),
    role: role,
    isActive: true,
  };
}

export async function signOutStaff(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
}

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
      role: data.role,
      isActive: data.is_active,
    };
  } catch {
    return null;
  }
}
