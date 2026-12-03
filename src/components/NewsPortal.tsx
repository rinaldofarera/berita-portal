import * as React from 'react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Search, PenSquare, LogIn, LogOut, Trash2, ShieldCheck, Newspaper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { BlurText } from '@/components/reactbits/BlurText';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { AuthModal } from '@/components/AuthModal';
import type { UserProfile } from '@/components/CommentSection';

export interface Article {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  author: string;
  authorId: string | null;
  publishedAt: string;
  image: string;
  alt: string;
}

const CATEGORIES = ['Semua', 'Nasional', 'Daerah', 'Ekonomi', 'Teknologi'];
const IMAGE_PRESETS = [
  { label: 'Meja Redaksi', value: '/assets/img/photo-d183.jpg' },
  { label: 'Arsip Ekonomi', value: '/assets/img/photo-c877.jpg' },
  { label: 'Catatan Teknis', value: '/assets/img/photo-d185.jpg' },
  { label: 'Ruang Baca', value: '/assets/img/photo-c822.jpg' }
];

export function NewsPortal({
  initialArticles,
  currentUser
}: {
  initialArticles: Article[];
  currentUser: UserProfile | null;
}) {
  const [articles, setArticles] = React.useState<Article[]>(initialArticles);
  const [category, setCategory] = React.useState('Semua');
  const [query, setQuery] = React.useState('');
  const [authOpen, setAuthOpen] = React.useState(false);
  const [writeOpen, setWriteOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Article | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [title, setTitle] = React.useState('');
  const [catInput, setCatInput] = React.useState('Nasional');
  const [summary, setSummary] = React.useState('');
  const [body, setBody] = React.useState('');
  const [image, setImage] = React.useState('/assets/img/photo-d183.jpg');

  const canWrite =
    currentUser && (currentUser.role === 'jurnalis' || currentUser.role === 'admin' || currentUser.role === 'superadmin');

  const filtered = React.useMemo(() => {
    return articles.filter((a) => {
      const matchCat = category === 'Semua' || a.category === category;
      const needle = query.trim().toLowerCase();
      const matchQ =
        !needle || `${a.title} ${a.summary} ${a.author} ${a.category}`.toLowerCase().includes(needle);
      return matchCat && matchQ;
    });
  }, [articles, category, query]);

  const headline = filtered[0];
  const rest = filtered.slice(1);
  const popular = articles.slice(0, 5);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    toast.success('Anda telah keluar.');
    window.location.assign('/');
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category: catInput, summary, body, image })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal menerbitkan berita.');
        return;
      }
      setArticles((prev) => [data.article, ...prev]);
      setTitle('');
      setSummary('');
      setBody('');
      setWriteOpen(false);
      toast.success('Berita berhasil diterbitkan!');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDeleteArticle() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/articles/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal menghapus berita.');
        return;
      }
      setArticles((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      toast.success('Berita berhasil dihapus.');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setDeleteTarget(null);
    }
  }

  function canDeleteArticle(a: Article) {
    if (!currentUser) return false;
    return currentUser.role === 'admin' || currentUser.role === 'superadmin' || a.authorId === currentUser.id;
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-pink-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <a href="/" className="flex items-center gap-2 text-xl font-bold text-pink-950">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-700 text-white">
              <Newspaper className="h-4 w-4" />
            </span>
            Kabar Harian
          </a>

          <div className="relative ml-auto flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari berita atau penulis..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser?.role === 'superadmin' && (
              <a href="/admin/users">
                <Button variant="outline" size="sm">
                  <ShieldCheck className="h-4 w-4" />
                  Kelola Pengguna
                </Button>
              </a>
            )}
            {canWrite && (
              <Button size="sm" onClick={() => setWriteOpen(true)}>
                <PenSquare className="h-4 w-4" />
                Tulis Berita
              </Button>
            )}
            {currentUser ? (
              <div className="flex items-center gap-2">
                <Badge variant="role">
                  {currentUser.full_name} ({currentUser.role})
                </Badge>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Keluar
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)}>
                <LogIn className="h-4 w-4" />
                Masuk / Daftar
              </Button>
            )}
          </div>
        </div>

        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-pink-700 text-white shadow-xs'
                  : 'bg-pink-50 text-pink-900 hover:bg-pink-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-7 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {headline ? (
            <SpotlightCard>
              <a href={`/berita/${headline.id}`} className="block">
                <img
                  src={headline.image}
                  alt={headline.alt}
                  className="h-64 w-full object-cover sm:h-80"
                />
              </a>
              <div className="p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="solid">{headline.category}</Badge>
                    <span className="text-xs text-pink-700">
                      {headline.author} • {new Date(headline.publishedAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                  {canDeleteArticle(headline) && (
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(headline)}>
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  )}
                </div>
                <a href={`/berita/${headline.id}`} className="block">
                  <h1 className="text-2xl font-bold leading-snug text-pink-950 hover:text-pink-700 sm:text-3xl">
                    <BlurText text={headline.title} />
                  </h1>
                </a>
                <p className="mt-3 text-sm leading-relaxed text-pink-800">{headline.summary}</p>
              </div>
            </SpotlightCard>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-sm text-pink-700">
                Belum ada berita yang cocok dengan pencarian Anda.
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {rest.map((item, i) => (
              <SpotlightCard key={item.id} delay={i * 0.04}>
                <a href={`/berita/${item.id}`} className="block">
                  <img src={item.image} alt={item.alt} className="h-44 w-full object-cover" />
                </a>
                <div className="p-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Badge>{item.category}</Badge>
                    {canDeleteArticle(item) && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(item)}>
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>
                  <a href={`/berita/${item.id}`} className="block">
                    <h2 className="text-base font-bold leading-snug text-pink-950 hover:text-pink-700">
                      {item.title}
                    </h2>
                  </a>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-pink-800">{item.summary}</p>
                  <p className="mt-3 text-[11px] text-pink-600">
                    {item.author} • {new Date(item.publishedAt).toLocaleDateString('id-ID')}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-pink-950">Terpopuler</h2>
            </CardHeader>
            <CardContent className="divide-y divide-pink-100 p-0">
              {popular.map((p, idx) => (
                <motion.a
                  key={p.id}
                  href={`/berita/${p.id}`}
                  whileHover={{ x: 4 }}
                  className="flex items-start gap-3.5 px-5 py-4 transition hover:bg-pink-50/50"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-xs font-bold text-pink-800">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold leading-snug text-pink-950">{p.title}</p>
                    <span className="mt-1 block text-[11px] text-pink-600">{p.category}</span>
                  </div>
                </motion.a>
              ))}
            </CardContent>
          </Card>
        </aside>
      </main>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />

      <Dialog open={writeOpen} onOpenChange={setWriteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tulis Berita Baru</DialogTitle>
            <DialogDescription>Terbitkan berita langsung ke portal Kabar Harian.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePublish} className="space-y-4 p-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-pink-900">Judul Berita</label>
              <Input required minLength={6} value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-pink-900">Kategori</label>
                <select
                  value={catInput}
                  onChange={(e) => setCatInput(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-pink-950"
                >
                  {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-pink-900">Foto Ilustrasi</label>
                <select
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-pink-950"
                >
                  {IMAGE_PRESETS.map((img) => (
                    <option key={img.value} value={img.value}>{img.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-pink-900">Ringkasan</label>
              <Input required minLength={10} value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-pink-900">Isi Lengkap Berita</label>
              <Textarea required minLength={15} value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Menerbitkan...' : 'Terbitkan Berita'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Berita?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            Berita <strong>{deleteTarget?.title}</strong> beserta seluruh komentarnya akan dihapus permanen.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">Batal</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive" onClick={confirmDeleteArticle}>
                Ya, Hapus Berita
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
