import { parseCookieHeader } from '@supabase/ssr';
import { createSupabaseServer } from '@/lib/supabase';
import { json } from '@/lib/http';

export async function POST({ request, cookies }) {
  const supabase = createSupabaseServer(request, cookies);
  if (supabase) await supabase.auth.signOut();

  // Pastikan seluruh cookie sesi Supabase terhapus bersih
  const raw = request.headers.get('cookie') ?? '';
  for (const { name } of parseCookieHeader(raw)) {
    if (name.startsWith('sb-')) {
      cookies.delete(name, { path: '/' });
    }
  }

  return json({ ok: true });
}
