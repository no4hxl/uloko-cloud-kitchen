/**
 * Supabase Edge Function: `invite-admin`
 * Verifies that the caller is an active admin in `staff_profiles`, invites a new
 * admin user via Supabase Auth Admin API, and upserts their `staff_profiles` row.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const appUrl = Deno.env.get('APP_URL')?.trim().replace(/\/$/, '');

const corsHeaders = {
  'Access-Control-Allow-Origin': appUrl || 'null',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/** Helper to return a JSON response with CORS headers. */
function response(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return response({ error: 'Method not allowed.' }, 405);
  }

  if (!appUrl) {
    return response({ error: 'APP_URL is not configured for invite-admin.' }, 500);
  }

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
  if (authError || !authData.user) {
    return response({ error: 'Invalid or expired session.' }, 401);
  }

  const { data: callerProfile, error: callerError } = await adminClient
    .from('staff_profiles')
    .select('id, is_active')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (callerError || !callerProfile?.is_active) {
    return response({ error: 'Only an active admin can invite another admin.' }, 403);
  }

  let body: { fullName?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return response({ error: 'Invalid request body.' }, 400);
  }

  const fullName = body.fullName?.trim() || '';
  const email = body.email?.trim().toLowerCase() || '';
  if (fullName.length < 2) return response({ error: 'A full name is required.' }, 400);
  if (!/^\S+@\S+\.\S+$/.test(email)) return response({ error: 'A valid email is required.' }, 400);

  const redirectTo = appUrl ? `${appUrl.replace(/\/$/, '')}/admin/login?setup=1` : undefined;
  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    ...(redirectTo ? { redirectTo } : {}),
  });

  if (inviteError || !invited.user) {
    return response({ error: inviteError?.message || 'Could not send the invitation.' }, 400);
  }

  const { error: profileError } = await adminClient.from('staff_profiles').upsert({
    id: invited.user.id,
    email,
    full_name: fullName,
    is_active: true,
  });

  if (profileError) {
    return response({ error: profileError.message }, 500);
  }

  return response({ success: true });
});
