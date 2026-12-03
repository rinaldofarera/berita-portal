import { ALLOWED_ROLES, getCurrentSession } from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

export async function GET({ request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile || profile.role !== 'superadmin') return json({ error: 'Khusus Superadmin.' }, 403);

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: false });

  if (error) return json({ error: error.message }, 400);
  return json({ users: data || [] });
}

export async function PATCH({ request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile || profile.role !== 'superadmin') return json({ error: 'Khusus Superadmin.' }, 403);

  const body = await readBody(request);
  const userId = String(body?.userId || '').trim();
  const role = String(body?.role || '').trim();

  if (!userId || !ALLOWED_ROLES.has(role)) return json({ error: 'Data pengguna atau role tidak valid.' }, 400);
  if (userId === profile.id && role !== 'superadmin') {
    return json({ error: 'Superadmin tidak dapat menurunkan rolenya sendiri.' }, 400);
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id, email, full_name, role')
    .single();

  if (error) return json({ error: error.message }, 400);
  return json({ user: data });
}
