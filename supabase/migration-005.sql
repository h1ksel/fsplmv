-- Документи турніру і матчів (регламент): файл у сховищі або посилання.
create table if not exists public.tournament_documents (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  file_path text check (file_path is null or (char_length(file_path) <= 200 and file_path ~ '^[A-Za-z0-9][A-Za-z0-9/_.-]*$')),
  link_url text check (link_url is null or (char_length(link_url) <= 500 and link_url ~* '^https?://')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  constraint tournament_documents_one_source check (num_nonnulls(file_path, link_url) = 1)
);

create index if not exists tournament_documents_tournament_idx on public.tournament_documents (tournament_id);
create index if not exists tournament_documents_match_idx on public.tournament_documents (match_id);

alter table public.tournament_documents enable row level security;

drop policy if exists "read tournament documents" on public.tournament_documents;
create policy "read tournament documents" on public.tournament_documents for select
  using (public.is_organizer() or exists (
    select 1 from public.tournaments t where t.id = tournament_id and t.is_published));

drop policy if exists "organizers write tournament documents" on public.tournament_documents;
create policy "organizers write tournament documents" on public.tournament_documents for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tournament-docs', 'tournament-docs', true, 10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg', 'image/png', 'image/webp'
  ]
)
on conflict (id) do update
  set public = true,
      file_size_limit = 10485760,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "organizers upload tournament docs" on storage.objects;
create policy "organizers upload tournament docs" on storage.objects for insert to authenticated
  with check (bucket_id = 'tournament-docs' and public.is_organizer());

drop policy if exists "organizers update tournament docs" on storage.objects;
create policy "organizers update tournament docs" on storage.objects for update to authenticated
  using (bucket_id = 'tournament-docs' and public.is_organizer())
  with check (bucket_id = 'tournament-docs' and public.is_organizer());

drop policy if exists "organizers delete tournament docs" on storage.objects;
create policy "organizers delete tournament docs" on storage.objects for delete to authenticated
  using (bucket_id = 'tournament-docs' and public.is_organizer());
