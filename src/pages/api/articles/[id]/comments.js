import { getCurrentSession, listComments } from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

export async function GET({ params, request, cookies }) {
  const { supabase } = await getCurrentSession(request, cookies);
  const comments = await listComments(supabase, params.id);
  return json({ comments });
}

export async function POST({ params, request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi.' }, 503);
  if (!profile) return json({ error: 'Silakan masuk dengan email dan password untuk berkomentar.' }, 401);

  const body = await readBody(request);
  const content = String(body?.content || '').trim();
  if (content.length < 2) return json({ error: 'Komentar terlalu singkat.' }, 400);
  if (content.length > 1000) return json({ error: 'Komentar maksimal 1000 karakter.' }, 400);

  const { data, error } = await supabase
    .from('comments')
    .insert({
      article_id: params.id,
      user_id: profile.id,
      author_name: profile.full_name,
      content
    })
    .select('id, article_id, user_id, author_name, content, created_at')
    .single();

  if (error) return json({ error: error.message }, 400);
  return json({ comment: data }, 201);
}
