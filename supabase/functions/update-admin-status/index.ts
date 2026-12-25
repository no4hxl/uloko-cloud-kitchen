/**
 * Supabase Edge Function: `update-admin-status`
 * Allows an active admin to deactivate/reactivate another admin.
 * Self-deactivation and removal of the last active admin are blocked.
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
  if (!authorization?.startsWith('Bearer ')) return response({ error: 'Authentication is required.' }, 401);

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
    return response({ error: 'Only an active admin can change admin access.' }, 403);
  }

  let body: { userId?: string; isActive?: boolean };
  try {
    body = await request.json();
  } catch {
    return response({ error: 'Invalid request body.' }, 400);
  }

  const userId = body.userId?.trim() || '';
  if (!userId || typeof body.isActive !== 'boolean') {
    return response({ error: 'userId and isActive are required.' }, 400);
  }
  if (userId === authData.user.id) {
    return response({ error: 'You cannot deactivate your own admin account.' }, 400);
  }

  const { data: target, error: targetError } = await adminClient
    .from('staff_profiles')
    .select('id, is_active')
    .eq('id', userId)
    .maybeSingle();
  if (targetError || !target) return response({ error: 'Admin user was not found.' }, 404);

  if (!body.isActive && target.is_active) {
    const { count, error: countError } = await adminClient
      .from('staff_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);
    if (countError) return response({ error: countError.message }, 500);
    if ((count || 0) <= 1) return response({ error: 'The last active admin cannot be deactivated.' }, 400);
  }

  const { error: updateError } = await adminClient
    .from('staff_profiles')
    .update({ is_active: body.isActive, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (updateError) return response({ error: updateError.message }, 500);

  return response({ success: true, userId, isActive: body.isActive });
});
