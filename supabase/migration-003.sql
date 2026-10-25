create table if not exists public.site_links (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'other'
    check (kind in ('instagram', 'telegram', 'youtube', 'facebook', 'tiktok', 'discord', 'viber', 'website', 'email', 'other')),
  label text not null check (char_length(label) between 1 and 60),
  url text not null check (char_length(url) <= 500 and url ~* '^(https?://|mailto:)'),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.site_links enable row level security;

drop policy if exists "read site links" on public.site_links;
create policy "read site links" on public.site_links for select using (true);

drop policy if exists "organizers write site links" on public.site_links;
create policy "organizers write site links" on public.site_links for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());
