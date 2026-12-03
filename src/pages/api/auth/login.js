import { createSupabaseServer } from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

export async function POST({ request, cookies }) {
  const supabase = createSupabaseServer(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi di .env' }, 503);

  const body = await readBody(request);
  const email = String(body?.email || '').trim();
  const password = String(body?.password || '');

  if (!email || !password) return json({ error: 'Email dan password wajib diisi.' }, 400);

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return json({ error: 'Email atau password salah.' }, 401);

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', data.user.id)
    .single();

  return json({ user: profile || { id: data.user.id, email: data.user.email, full_name: email.split('@')[0], role: 'user' } });
}
