import crypto from 'node:crypto';
import {
  ALLOWED_CATEGORIES,
  getCurrentSession,
  listArticles,
  normalizeArticle
} from '@/lib/supabase';
import { json, readBody } from '@/lib/http';

const WRITER_ROLES = new Set(['jurnalis', 'admin', 'superadmin']);

export async function GET({ request, cookies, url }) {
  const { supabase } = await getCurrentSession(request, cookies);
  const category = url.searchParams.get('category') || 'Semua';
  const q = url.searchParams.get('q') || '';
  const articles = await listArticles(supabase, { category, q });
  return json({ articles });
}

export async function POST({ request, cookies }) {
  const { supabase, profile } = await getCurrentSession(request, cookies);
  if (!supabase) return json({ error: 'Supabase belum dikonfigurasi di .env' }, 503);
  if (!profile) return json({ error: 'Silakan masuk terlebih dahulu.' }, 401);
  if (!WRITER_ROLES.has(profile.role)) {
    return json({ error: 'Hanya jurnalis, admin, atau superadmin yang boleh menerbitkan berita.' }, 403);
  }

  const body = await readBody(request);
  const title = String(body?.title || '').trim();
  const summary = String(body?.summary || '').trim();
  const content = String(body?.body || '').trim();
  const category = String(body?.category || '').trim();
  const image = String(body?.image || '/assets/img/photo-d183.jpg').trim() || '/assets/img/photo-d183.jpg';

  if (title.length < 6) return json({ error: 'Judul minimal 6 karakter.' }, 400);
  if (summary.length < 10) return json({ error: 'Ringkasan minimal 10 karakter.' }, 400);
  if (content.length < 15) return json({ error: 'Isi berita minimal 15 karakter.' }, 400);
  if (!ALLOWED_CATEGORIES.has(category)) return json({ error: 'Kategori tidak valid.' }, 400);

  const row = {
    id: `art-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    title,
    summary,
    body: content,
    category,
    author: profile.full_name,
    author_id: profile.id,
    published_at: new Date().toISOString(),
    image: image.startsWith('/') || image.startsWith('http') ? image : `/${image}`,
    alt: title
  };

  const { data, error } = await supabase.from('articles').insert(row).select('*').single();
  if (error) return json({ error: error.message }, 400);
  return json({ article: normalizeArticle(data) }, 201);
}
