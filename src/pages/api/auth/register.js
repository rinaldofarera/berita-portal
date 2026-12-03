import { createSupabaseServer } from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

export async function POST({ request, cookies }) {
  const supabase = createSupabaseServer(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi di .env' }, 503);

  const body = await readBody(request);
  const email = String(body?.email || '').trim();
  const password = String(body?.password || '');
  const fullName = String(body?.fullName || '').trim() || email.split('@')[0];

  if (!email || password.length < 6) {
    return json({ error: 'Email wajib diisi dan password minimal 6 karakter.' }, 400);
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } }
  });
  if (error) return json({ error: error.message }, 400);

  return json({
    message: data.session
      ? 'Akun berhasil dibuat dan langsung masuk.'
      : 'Akun berhasil dibuat. Silakan cek email untuk konfirmasi lalu masuk.',
    signedIn: Boolean(data.session)
  }, 201);
}
