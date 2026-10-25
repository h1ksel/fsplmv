create table if not exists public.tournament_photos (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  path text not null unique check (char_length(path) <= 200 and path ~ '^[A-Za-z0-9][A-Za-z0-9/_.-]*$'),
  caption text not null default '' check (char_length(caption) <= 200),
  is_cover boolean not null default false,
  show_on_home boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists tournament_photos_tournament_idx on public.tournament_photos (tournament_id);
create unique index if not exists tournament_photos_one_cover on public.tournament_photos (tournament_id) where is_cover;

alter table public.tournament_photos enable row level security;

drop policy if exists "read tournament photos" on public.tournament_photos;
create policy "read tournament photos" on public.tournament_photos for select
  using (public.is_organizer() or exists (
    select 1 from public.tournaments t where t.id = tournament_id and t.is_published));

drop policy if exists "organizers write tournament photos" on public.tournament_photos;
create policy "organizers write tournament photos" on public.tournament_photos for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

create or replace function public.set_cover_photo(p_photo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t uuid;
begin
  if not public.is_organizer() then
    raise exception 'Немає доступу';
  end if;
  select tournament_id into t from public.tournament_photos where id = p_photo;
  if t is null then
    raise exception 'Фото не знайдено';
  end if;
  update public.tournament_photos set is_cover = false where tournament_id = t and is_cover;
  update public.tournament_photos set is_cover = true where id = p_photo;
end;
$$;

revoke all on function public.set_cover_photo(uuid) from public, anon;
grant execute on function public.set_cover_photo(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tournament-photos', 'tournament-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "organizers upload tournament photos" on storage.objects;
create policy "organizers upload tournament photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'tournament-photos' and public.is_organizer());

drop policy if exists "organizers update tournament photos" on storage.objects;
create policy "organizers update tournament photos" on storage.objects for update to authenticated
  using (bucket_id = 'tournament-photos' and public.is_organizer())
  with check (bucket_id = 'tournament-photos' and public.is_organizer());

drop policy if exists "organizers delete tournament photos" on storage.objects;
create policy "organizers delete tournament photos" on storage.objects for delete to authenticated
  using (bucket_id = 'tournament-photos' and public.is_organizer());
