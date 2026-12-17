-- Aria — Faz 1 şeması
-- İşletmeler, yüklenen fotoğraflar, üretilen gönderiler, sohbet ve kredi defteri.
-- Tüm tablolarda Row Level Security açık: kullanıcı yalnızca kendi verisini görür.

-- ===== Profiller =====
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  plan text not null default 'free' check (plan in ('free', 'baslangic', 'premium', 'isletme', 'influencer', 'ajans')),
  created_at timestamptz not null default now()
);

-- ===== İşletmeler (bir kullanıcının birden çok işletmesi olabilir: ajans planı) =====
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text,
  brief text not null,                 -- kullanıcının kendi anlatımı
  profile jsonb not null default '{}', -- asistanın çıkardığı: sektör, şehir, ton, hedef kitle, fiyatlar…
  created_at timestamptz not null default now()
);
create index on public.businesses (owner_id);

-- ===== Yüklenen fotoğraflar (dosya Storage'da, burada kaydı) =====
create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,          -- uploads/<owner_id>/<file>
  mime_type text,
  width int,
  height int,
  created_at timestamptz not null default now()
);
create index on public.uploads (business_id);

-- ===== Gönderiler (görsel veya video) =====
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  status text not null default 'generating' check (status in ('generating', 'ready', 'failed', 'scheduled', 'published')),
  media_path text,                     -- posts/<owner_id>/<file>
  thumbnail_path text,
  caption text,
  source_upload_ids uuid[] not null default '{}',
  scheduled_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.posts (business_id, created_at desc);

-- ===== Üretim işleri (fal.ai vb. istekleri, maliyet takibi) =====
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts (id) on delete set null,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null,              -- 'fal'
  model text not null,
  request_id text,                     -- sağlayıcının iş kimliği
  prompt text,
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  cost_usd numeric(10, 4),
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on public.generations (owner_id, created_at desc);

-- ===== Sohbet mesajları =====
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on public.messages (business_id, created_at);

-- ===== Kredi defteri (bakiye = toplam) =====
create table public.credit_ledger (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,                  -- + yükleme / - harcama
  reason text not null,                -- 'signup_bonus', 'image', 'video', 'subscription', 'refund'
  generation_id uuid references public.generations (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.credit_ledger (owner_id);

create view public.credit_balances with (security_invoker = true) as
  select owner_id, coalesce(sum(delta), 0)::int as balance
  from public.credit_ledger group by owner_id;

-- ===== Yeni kullanıcı: profil + hoş geldin kredisi =====
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  insert into public.credit_ledger (owner_id, delta, reason)
  values (new.id, 30, 'signup_bonus');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Row Level Security =====
alter table public.profiles      enable row level security;
alter table public.businesses    enable row level security;
alter table public.uploads       enable row level security;
alter table public.posts         enable row level security;
alter table public.generations   enable row level security;
alter table public.messages      enable row level security;
alter table public.credit_ledger enable row level security;

create policy "own profile" on public.profiles
  for select using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles
  for update using ((select auth.uid()) = id);

create policy "own businesses" on public.businesses
  for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "own uploads" on public.uploads
  for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "own messages" on public.messages
  for all using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "read own posts" on public.posts
  for select using ((select auth.uid()) = owner_id);
create policy "update own posts" on public.posts
  for update using ((select auth.uid()) = owner_id);
create policy "read own generations" on public.generations
  for select using ((select auth.uid()) = owner_id);
create policy "read own credits" on public.credit_ledger
  for select using ((select auth.uid()) = owner_id);
-- posts / generations / credit_ledger INSERT'leri yalnızca sunucu (service role) yapar.

-- ===== Storage =====
insert into storage.buckets (id, name, public) values
  ('uploads', 'uploads', false),
  ('posts', 'posts', false)
on conflict (id) do nothing;

create policy "upload own files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "read own files" on storage.objects
  for select to authenticated
  using (bucket_id in ('uploads', 'posts') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own uploads" on storage.objects
  for delete to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
