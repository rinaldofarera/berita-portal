import * as React from 'react';
import { toast } from 'sonner';
import { LogIn, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AuthModal({
  open,
  onOpenChange,
  onSuccess
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess?: () => void;
}) {
  const [mode, setMode] = React.useState<'login' | 'register'>('login');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { email, password, fullName };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Terjadi kesalahan.');
        return;
      }
      if (mode === 'register' && !data.signedIn) {
        toast.success(data.message);
        setMode('login');
        return;
      }
      toast.success(mode === 'login' ? 'Berhasil masuk!' : 'Akun dibuat & berhasil masuk!');
      onOpenChange(false);
      if (onSuccess) onSuccess();
      else window.location.reload();
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'login' ? 'Masuk ke Kabar Harian' : 'Daftar Akun Pembaca'}</DialogTitle>
          <DialogDescription>
            {mode === 'login'
              ? 'Gunakan email dan password terdaftar untuk berkomentar atau mengelola berita.'
              : 'Buat akun gratis untuk ikut berdiskusi di kolom komentar berita.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="flex gap-2 rounded-xl bg-pink-50 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-pink-900 shadow-xs' : 'text-pink-700'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-pink-900 shadow-xs' : 'text-pink-700'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-pink-900">Nama Lengkap</label>
              <Input
                required
                placeholder="Contoh: Siti Rahma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-pink-900">Email</label>
            <Input
              type="email"
              required
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-pink-900">Password</label>
            <Input
              type="password"
              required
              minLength={6}
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Daftar Akun'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
