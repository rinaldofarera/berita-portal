import * as React from 'react';
import { toast } from 'sonner';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'jurnalis' | 'admin' | 'superadmin';
  created_at: string;
}

export function RoleManager({
  initialUsers,
  currentUserId
}: {
  initialUsers: UserRow[];
  currentUserId: string;
}) {
  const [users, setUsers] = React.useState<UserRow[]>(initialUsers);
  const [pending, setPending] = React.useState<{ user: UserRow; nextRole: UserRow['role'] } | null>(null);

  async function applyRoleChange() {
    if (!pending) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: pending.user.id, role: pending.nextRole })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal mengubah role.');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === pending.user.id ? { ...u, role: data.user.role } : u)));
      toast.success(`Role ${pending.user.full_name} diubah menjadi ${pending.nextRole}.`);
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-700 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-pink-950">Kelola Pengguna & Role</h1>
            <p className="text-sm text-pink-700">Khusus Superadmin: atur hak akses pembaca, jurnalis, dan admin.</p>
          </div>
        </div>
        <a href="/">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Button>
        </a>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role Saat Ini</TableHead>
            <TableHead>Ubah Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-semibold text-pink-950">{u.full_name}</TableCell>
              <TableCell className="text-pink-800">{u.email}</TableCell>
              <TableCell>
                <Badge variant={u.role === 'superadmin' ? 'solid' : 'role'}>{u.role}</Badge>
              </TableCell>
              <TableCell>
                {u.id === currentUserId ? (
                  <span className="text-xs text-pink-600">Akun Anda (Superadmin)</span>
                ) : (
                  <select
                    value={u.role}
                    onChange={(e) => setPending({ user: u, nextRole: e.target.value as UserRow['role'] })}
                    className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 text-sm text-pink-950 focus:border-pink-600 focus:outline-none"
                  >
                    <option value="user">user</option>
                    <option value="jurnalis">jurnalis</option>
                    <option value="admin">admin</option>
                    <option value="superadmin">superadmin</option>
                  </select>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={Boolean(pending)} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ubah Role Pengguna?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            Ubah hak akses <strong>{pending?.user.full_name}</strong> dari{' '}
            <strong>{pending?.user.role}</strong> menjadi <strong>{pending?.nextRole}</strong>?
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">Batal</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button onClick={applyRoleChange}>Ya, Ubah Role</Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
