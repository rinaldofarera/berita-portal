import * as React from 'react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Trash2, LogIn } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { AuthModal } from '@/components/AuthModal';

export interface CommentItem {
  id: string;
  article_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'jurnalis' | 'admin' | 'superadmin';
}

export function CommentSection({
  articleId,
  initialComments,
  currentUser
}: {
  articleId: string;
  initialComments: CommentItem[];
  currentUser: UserProfile | null;
}) {
  const [comments, setComments] = React.useState<CommentItem[]>(initialComments);
  const [content, setContent] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [authOpen, setAuthOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<CommentItem | null>(null);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) {
      toast.error('Komentar tidak boleh kosong.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal mengirim komentar.');
        return;
      }
      setComments((prev) => [data.comment, ...prev]);
      setContent('');
      toast.success('Komentar berhasil dikirim!');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setSending(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/comments/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal menghapus komentar.');
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success('Komentar dihapus.');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setDeleteTarget(null);
    }
  }

  return (
    <section className="mt-8">
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-pink-700" />
            <h2 className="text-lg font-bold text-pink-950">Komentar Pembaca ({comments.length})</h2>
          </div>
          {currentUser && <Badge variant="role">{currentUser.full_name}</Badge>}
        </CardHeader>

        <CardContent className="space-y-6">
          {currentUser ? (
            <form onSubmit={submitComment} className="space-y-3">
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis pendapat Anda dengan sopan..."
                maxLength={1000}
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={sending}>
                  <Send className="h-4 w-4" />
                  {sending ? 'Mengirim...' : 'Kirim Komentar'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-pink-200 bg-pink-50/70 p-4 sm:flex-row sm:items-center">
              <p className="text-sm text-pink-900">
                Ingin ikut berkomentar? Masuk terlebih dahulu menggunakan email dan password Anda.
              </p>
              <Button size="sm" onClick={() => setAuthOpen(true)}>
                <LogIn className="h-4 w-4" />
                Masuk / Daftar
              </Button>
            </div>
          )}

          <div className="space-y-3">
            <AnimatePresence>
              {comments.length === 0 ? (
                <p className="py-4 text-center text-sm text-pink-600">
                  Belum ada komentar. Jadilah yang pertama berkomentar!
                </p>
              ) : (
                comments.map((c) => {
                  const canDelete =
                    currentUser &&
                    (currentUser.role === 'admin' ||
                      currentUser.role === 'superadmin' ||
                      currentUser.id === c.user_id);
                  return (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="rounded-xl border border-pink-100 bg-pink-50/35 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-pink-950">{c.author_name}</span>
                          <span className="text-xs text-pink-600">
                            {new Date(c.created_at).toLocaleString('id-ID', {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })}
                          </span>
                        </div>
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(c)}
                            title="Hapus komentar"
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-pink-950">{c.content}</p>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Komentar?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            Komentar dari <strong>{deleteTarget?.author_name}</strong> akan dihapus permanen dan tidak bisa dikembalikan.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">Batal</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive" onClick={confirmDelete}>
                Ya, Hapus
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
