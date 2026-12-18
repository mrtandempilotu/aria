-- Aria — video işlerinin durumu Supabase'de (sunucu diski kalıcı değil: Vercel).
-- posts satırı videonun kendisi; job alanı üretim ayrıntıları (Higgsfield iş numaraları, dış ses, müzik, yazılar).
-- job sadece sunucuda okunur/yazılır (service role); kullanıcıya açık sütunlar RLS ile kendi satırlarıdır.

alter table public.posts
  add column if not exists title text,
  add column if not exists hashtags text[] not null default '{}',
  add column if not exists job jsonb not null default '{}',
  add column if not exists credits_charged int not null default 0,
  add column if not exists refunded boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists posts_owner_created_idx on public.posts (owner_id, created_at desc);

-- Kullanıcı kendi gönderisinin iç üretim ayrıntılarını (job, kredi alanları) değiştiremesin:
-- güncelleme izni yalnızca metin alanlarıyla sınırlı.
drop policy if exists "update own posts" on public.posts;
revoke update on public.posts from authenticated;
grant update (caption, title, hashtags, scheduled_at) on public.posts to authenticated;
create policy "update own posts" on public.posts
  for update using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

-- Kullanıcı job sütununu okuyamasın (prompt'lar ve sağlayıcı iş numaraları iç bilgi).
revoke select on public.posts from anon, authenticated;
grant select (id, business_id, owner_id, kind, status, media_path, thumbnail_path, caption, title, hashtags,
              source_upload_ids, scheduled_at, published_at, created_at, updated_at)
  on public.posts to authenticated;
