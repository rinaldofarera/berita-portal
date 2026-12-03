-- Jalankan skrip ini di Supabase -> SQL Editor -> New Query

-- 1. Tabel profil & role pengguna
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Pembaca',
  role text not null default 'user' check (role in ('user', 'jurnalis', 'admin', 'superadmin')),
  created_at timestamptz not null default now()
);

-- Fungsi bantu untuk membaca role pengguna yang sedang login (mencegah rekursi RLS)
create or replace function public.current_user_role()
returns text
language sql
security definer
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Otomatis buat profil 'user' setiap ada pendaftaran baru di Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Tabel berita
create table if not exists public.articles (
  id text primary key,
  title text not null,
  summary text not null,
  body text not null,
  category text not null check (category in ('Nasional', 'Daerah', 'Ekonomi', 'Teknologi')),
  author text not null,
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz not null default now(),
  image text not null default '/assets/img/photo-d183.jpg',
  alt text not null default ''
);

alter table public.articles add column if not exists author_id uuid references public.profiles(id) on delete set null;

-- 3. Tabel komentar pembaca
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  article_id text not null references public.articles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

-- 4. Aktifkan keamanan baris (RLS) & izin akses dasar
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.articles, public.comments to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.articles enable row level security;
alter table public.comments enable row level security;

-- Kebijakan profiles
create policy "User lihat profil sendiri atau superadmin lihat semua"
  on public.profiles for select
  using (auth.uid() = id or public.current_user_role() = 'superadmin');

create policy "Superadmin boleh ubah role pengguna"
  on public.profiles for update
  using (public.current_user_role() = 'superadmin');

-- Kebijakan articles
create policy "Publik boleh membaca berita"
  on public.articles for select
  using (true);

create policy "Jurnalis dan admin boleh menerbitkan berita"
  on public.articles for insert
  with check (public.current_user_role() in ('jurnalis', 'admin', 'superadmin'));

create policy "Penulis atau admin boleh mengubah berita"
  on public.articles for update
  using (author_id = auth.uid() or public.current_user_role() in ('admin', 'superadmin'));

create policy "Penulis atau admin boleh menghapus berita"
  on public.articles for delete
  using (author_id = auth.uid() or public.current_user_role() in ('admin', 'superadmin'));

-- Kebijakan comments
create policy "Publik boleh membaca komentar"
  on public.comments for select
  using (true);

create policy "User login boleh mengirim komentar"
  on public.comments for insert
  with check (auth.uid() = user_id);

create policy "Pemilik komentar atau admin boleh menghapus komentar"
  on public.comments for delete
  using (user_id = auth.uid() or public.current_user_role() in ('admin', 'superadmin'));

-- 5. Data contoh awal
insert into public.articles (id, title, summary, body, category, author, published_at, image, alt)
values
  (
    'art-2026-01',
    'Pemerintah Daerah Percepat Digitalisasi Layanan Publik di Wilayah Perbatasan',
    'Lima kecamatan mulai mengoperasikan loket administrasi terpadu berbasis web untuk memangkas waktu tunggu warga dari tiga hari menjadi dua jam.',
    'Layanan administrasi kependudukan dan perizinan usaha di wilayah perbatasan kini terhubung langsung dengan pusat data kabupaten.',
    'Nasional',
    'Raka Pratama',
    '2026-12-03T08:30:00+07:00',
    '/assets/img/photo-d183.jpg',
    'Buku catatan terbuka dan pensil di atas meja kayu ruang redaksi'
  ),
  (
    'art-2026-02',
    'Harga Komoditas Pangan Pokok Stabil Menjelang Akhir Tahun di Pasar Tradisional',
    'Pasokan beras medium, minyak goreng, dan telur ayam tercatat mencukupi untuk enam minggu ke depan berdasarkan pantauan dinas perdagangan.',
    'Pantauan di tiga pasar induk menunjukkan harga beras medium bertahan di kisaran Rp13.200 per kilogram sejak awal pekan.',
    'Ekonomi',
    'Siti Nurhaliza',
    '2026-12-02T16:15:00+07:00',
    '/assets/img/photo-c877.jpg',
    'Tumpukan buku dan arsip laporan ekonomi di meja kerja'
  )
on conflict (id) do nothing;

-- Catatan: Setelah Anda daftar akun pertama di web, jalankan perintah ini di SQL Editor untuk menjadikannya Superadmin:
-- update public.profiles set role = 'superadmin' where email = 'email-anda@contoh.com';
