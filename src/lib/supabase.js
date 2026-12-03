import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import fs from 'node:fs/promises';
import path from 'node:path';

export const ALLOWED_CATEGORIES = new Set(['Nasional', 'Daerah', 'Ekonomi', 'Teknologi']);
export const ALLOWED_ROLES = new Set(['user', 'jurnalis', 'admin', 'superadmin']);
const FALLBACK_FILE = path.join(process.cwd(), 'data', 'articles.json');

export function isSupabaseConfigured() {
  const url = process.env.SUPABASE_URL || import.meta.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || import.meta.env.SUPABASE_KEY;
  return Boolean(url && key && !url.includes('kode-proyek-anda'));
}

export function createSupabaseServer(request, cookies) {
  const url = process.env.SUPABASE_URL || import.meta.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || import.meta.env.SUPABASE_KEY;
  if (!url || !key || url.includes('kode-proyek-anda')) return null;

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        const header = request?.headers?.get('cookie') ?? '';
        return parseCookieHeader(header);
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          if (!value || options?.maxAge === 0) {
            cookies.delete(name, { path: options?.path || '/' });
          } else {
            cookies.set(name, value, {
              path: '/',
              httpOnly: true,
              sameSite: 'lax',
              secure: import.meta.env.PROD,
              ...options
            });
          }
        }
      }
    }
  });
}

export async function getCurrentSession(request, cookies) {
  const supabase = createSupabaseServer(request, cookies);
  if (!supabase) return { supabase: null, user: null, profile: null };

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null, profile: null };

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', user.id)
    .single();

  return {
    supabase,
    user,
    profile: profile || {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Pembaca',
      role: 'user'
    }
  };
}

// shortcut: fallback JSON lokal hanya untuk pratinjau sebelum .env Supabase diisi
async function readFallbackArticles() {
  try {
    const raw = await fs.readFile(FALLBACK_FILE, 'utf8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function normalizeArticle(row) {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    body: row.body,
    category: row.category,
    author: row.author,
    authorId: row.author_id || row.authorId || null,
    publishedAt: row.published_at || row.publishedAt,
    image: row.image?.startsWith('/') ? row.image : `/${row.image || 'assets/img/photo-d183.jpg'}`,
    alt: row.alt || row.title
  };
}

export async function listArticles(supabase, { category = 'Semua', q = '' } = {}) {
  if (!supabase) {
    let items = (await readFallbackArticles()).map(normalizeArticle);
    items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    if (category && category !== 'Semua') items = items.filter((a) => a.category === category);
    if (q) {
      const needle = q.toLowerCase();
      items = items.filter((a) => `${a.title} ${a.summary} ${a.body} ${a.author}`.toLowerCase().includes(needle));
    }
    return items;
  }

  let query = supabase.from('articles').select('*').order('published_at', { ascending: false });
  if (category && category !== 'Semua') query = query.eq('category', category);
  if (q) {
    const clean = q.replace(/[,%()]/g, ' ').trim();
    if (clean) query = query.or(`title.ilike.%${clean}%,summary.ilike.%${clean}%,author.ilike.%${clean}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map(normalizeArticle);
}

export async function getArticle(supabase, id) {
  if (!supabase) {
    const items = await readFallbackArticles();
    const found = items.find((a) => a.id === id);
    return found ? normalizeArticle(found) : null;
  }
  const { data, error } = await supabase.from('articles').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? normalizeArticle(data) : null;
}

export async function listComments(supabase, articleId) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('comments')
    .select('id, article_id, user_id, author_name, content, created_at')
    .eq('article_id', articleId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}
