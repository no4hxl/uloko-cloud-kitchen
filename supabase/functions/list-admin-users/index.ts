/**
 * Supabase Edge Function: `list-admin-users`
 * Returns a safe, allowlisted view of invited Uloko admin users.
 * Auth Admin API access stays server-side.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const appUrl = Deno.env.get('APP_URL')?.trim().replace(/\/$/, '');
const corsHeaders = {
  'Access-Control-Allow-Origin': appUrl || 'null',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function response(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return response({ error: 'Method not allowed.' }, 405);
  if (!appUrl) return response({ error: 'APP_URL is not configured.' }, 500);

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return response({ error: 'Authentication is required.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return response({ error: 'Invalid or expired session.' }, 401);

  const { data: callerProfile, error: callerError } = await adminClient
    .from('staff_profiles')
    .select('id, is_active')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (callerError || !callerProfile?.is_active) {
    return response({ error: 'Only an active admin can view admin users.' }, 403);
  }

  const [{ data: profiles, error: profilesError }, { data: authUsers, error: usersError }] = await Promise.all([
    adminClient
      .from('staff_profiles')
      .select('id, email, full_name, is_active, created_at, updated_at')
      .order('created_at', { ascending: false }),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  if (profilesError || usersError) {
    return response({ error: profilesError?.message || usersError?.message || 'Could not load admin users.' }, 500);
  }

  const authById = new Map((authUsers?.users || []).map((user) => [user.id, user]));
  const users = (profiles || []).map((profile) => {
    const authUser = authById.get(profile.id);
    const isConfirmed = Boolean(authUser?.email_confirmed_at);
    const status = !profile.is_active ? 'deactivated' : isConfirmed ? 'active' : 'pending';

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      isActive: profile.is_active,
      status,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
      invitedAt: authUser?.invited_at || null,
      emailConfirmedAt: authUser?.email_confirmed_at || null,
      lastSignInAt: authUser?.last_sign_in_at || null,
    };
  });

  return response({ users });
});
