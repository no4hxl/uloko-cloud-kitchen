import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { StaffRole } from '@/types';

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
}

const DEMO_STAFF_PROFILES: Record<string, StaffProfile> = {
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

export async function signInStaff(
  email: string,
  password: string
): Promise<StaffProfile> {
  const cleanEmail = email.trim().toLowerCase();

  // 1. Supabase Auth if configured
  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

    if (authError || !authData.user) {
      throw new Error(authError?.message || 'Invalid staff email or password.');
    }

    // Verify staff profile in database
    const { data: profile, error: profileError } = await supabase
      .from('staff_profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      throw new Error('No authorized staff profile found for this user account.');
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

  // 2. Offline / Demo Mode fallback
  await new Promise((res) => setTimeout(res, 400));

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const matched = DEMO_STAFF_PROFILES[cleanEmail];
  if (matched) {
    return matched;
  }

  // Default fallback for any custom email in demo mode
  return {
    id: `staff-${Date.now()}`,
    email: cleanEmail,
    fullName: cleanEmail.split('@')[0].toUpperCase(),
    role: 'kitchen_staff',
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
      .single();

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
