/**
 * Supabase Edge Function: `upload-meal-image`
 * Validates image bytes server-side and uploads only approved meal images.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const bucket = 'meal-images';
const maxImageSizeBytes = 5 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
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

function hasValidImageSignature(bytes: Uint8Array, contentType: string): boolean {
  if (contentType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === 'image/png') return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value);
  if (contentType === 'image/webp') {
    return new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF'
      && new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
  }
  return false;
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

  const { data: profile, error: profileError } = await adminClient
    .from('staff_profiles')
    .select('is_active')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (profileError || !profile?.is_active) return response({ error: 'Only an active admin can upload meal images.' }, 403);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return response({ error: 'A multipart image upload is required.' }, 400);
  }

  const entry = formData.get('file');
  if (!(entry instanceof File)) return response({ error: 'A meal image file is required.' }, 400);
  if (!allowedTypes.has(entry.type)) return response({ error: 'Meal photos must be JPG, PNG, or WebP images.' }, 400);
  if (entry.size === 0 || entry.size > maxImageSizeBytes) return response({ error: 'Meal photos must be 5MB or smaller.' }, 400);

  const bytes = new Uint8Array(await entry.arrayBuffer());
  if (!hasValidImageSignature(bytes, entry.type)) return response({ error: 'The uploaded file is not a valid image.' }, 400);

  const filePath = `${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await adminClient.storage
    .from(bucket)
    .upload(filePath, bytes, { contentType: entry.type, cacheControl: '31536000', upsert: false });
  if (uploadError) return response({ error: uploadError.message }, 500);

  const { data: publicUrl } = adminClient.storage.from(bucket).getPublicUrl(filePath);
  return response({ publicUrl: publicUrl.publicUrl });
});
