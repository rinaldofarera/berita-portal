import { createSupabaseServer } from '@/lib/supabase';
import { json } from '@/lib/http';

export async function POST({ request, cookies }) {
  const supabase = createSupabaseServer(request, cookies);
  if (supabase) await supabase.auth.signOut();
  return json({ ok: true });
}
