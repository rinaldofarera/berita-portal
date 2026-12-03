import { getCurrentSession } from '@/lib/supabase';
import { json } from '@/lib/http';

export async function DELETE({ params, request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile) return json({ error: 'Silakan masuk terlebih dahulu.' }, 401);

  const { data: existing } = await supabase
    .from('comments')
    .select('id, user_id')
    .eq('id', params.commentId)
    .maybeSingle();

  if (!existing) return json({ error: 'Komentar tidak ditemukan.' }, 404);

  const canDelete = profile.role === 'admin' || profile.role === 'superadmin' || existing.user_id === profile.id;
  if (!canDelete) return json({ error: 'Anda tidak boleh menghapus komentar orang lain.' }, 403);

  const { error } = await supabase.from('comments').delete().eq('id', params.commentId);
  if (error) return json({ error: error.message }, 400);
  return json({ ok: true });
}
