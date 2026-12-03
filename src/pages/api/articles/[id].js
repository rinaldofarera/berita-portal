import {
  ALLOWED_CATEGORIES,
  getArticle,
  getCurrentSession,
  normalizeArticle
} from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

export async function GET({ params, request, cookies }) {
  const { supabase } = await getCurrentSession(request, cookies);
  const article = await getArticle(supabase, params.id);
  if (!article) return json({ error: 'Berita tidak ditemukan.' }, 404);
  return json({ article });
}

export async function PATCH({ params, request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile) return json({ error: 'Silakan masuk terlebih dahulu.' }, 401);

  const existing = await getArticle(supabase, params.id);
  if (!existing) return json({ error: 'Berita tidak ditemukan.' }, 404);

  const canEdit = profile.role === 'admin' || profile.role === 'superadmin' || existing.authorId === profile.id;
  if (!canEdit) return json({ error: 'Anda tidak memiliki izin mengubah berita ini.' }, 403);

  const body = await readBody(request);
  const updates = {};
  if (typeof body?.title === 'string' && body.title.trim().length >= 6) updates.title = body.title.trim();
  if (typeof body?.summary === 'string' && body.summary.trim().length >= 10) updates.summary = body.summary.trim();
  if (typeof body?.body === 'string' && body.body.trim().length >= 15) updates.body = body.body.trim();
  if (typeof body?.category === 'string' && ALLOWED_CATEGORIES.has(body.category)) updates.category = body.category;

  const { data, error } = await supabase
    .from('articles')
    .update(updates)
    .eq('id', params.id)
    .select('*')
    .single();
  if (error) return json({ error: error.message }, 400);
  return json({ article: normalizeArticle(data) });
}

export async function DELETE({ params, request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile) return json({ error: 'Silakan masuk terlebih dahulu.' }, 401);

  const existing = await getArticle(supabase, params.id);
  if (!existing) return json({ error: 'Berita tidak ditemukan.' }, 404);

  const canDelete = profile.role === 'admin' || profile.role === 'superadmin' || existing.authorId === profile.id;
  if (!canDelete) return json({ error: 'Anda tidak memiliki izin menghapus berita ini.' }, 403);

  const { error } = await supabase.from('articles').delete().eq('id', params.id);
  if (error) return json({ error: error.message }, 400);
  return json({ ok: true });
}
