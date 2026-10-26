-- 1) Ролі: admin (повний доступ) і judge (суддя: лише рахунок матчів і показники гравців).
alter table public.organizers add column if not exists role text not null default 'admin';
alter table public.organizers drop constraint if exists organizers_role_check;
alter table public.organizers add constraint organizers_role_check check (role in ('admin', 'judge', 'owner'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.organizers where user_id = auth.uid() and role in ('admin', 'owner'))
$$;

-- Писати в таблиці можуть лише адміністратори. Читати (включно з чернетками) можуть і судді.
drop policy if exists "organizers write tournaments" on public.tournaments;
drop policy if exists "admins write tournaments" on public.tournaments;
create policy "admins write tournaments" on public.tournaments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "organizers write teams" on public.teams;
drop policy if exists "admins write teams" on public.teams;
create policy "admins write teams" on public.teams for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "organizers write matches" on public.matches;
drop policy if exists "admins write matches" on public.matches;
create policy "admins write matches" on public.matches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "organizers write players" on public.players;
drop policy if exists "admins insert players" on public.players;
drop policy if exists "admins delete players" on public.players;
drop policy if exists "organizers update players" on public.players;
create policy "admins insert players" on public.players for insert to authenticated
  with check (public.is_admin());
create policy "admins delete players" on public.players for delete to authenticated
  using (public.is_admin());
create policy "organizers update players" on public.players for update to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

drop policy if exists "organizers write links" on public.site_links;
drop policy if exists "admins write links" on public.site_links;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'site_links' and cmd = 'ALL' loop
    execute format('drop policy %I on public.site_links', p.policyname);
  end loop;
end $$;
create policy "admins write links" on public.site_links for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "organizers write tournament photos" on public.tournament_photos;
drop policy if exists "admins write tournament photos" on public.tournament_photos;
create policy "admins write tournament photos" on public.tournament_photos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "organizers write tournament documents" on public.tournament_documents;
drop policy if exists "admins write tournament documents" on public.tournament_documents;
create policy "admins write tournament documents" on public.tournament_documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.set_cover_photo(p_photo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t uuid;
begin
  if not public.is_admin() then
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

-- Сховище файлів: лише адміністратори.
drop policy if exists "organizers upload tournament photos" on storage.objects;
drop policy if exists "organizers update tournament photos" on storage.objects;
drop policy if exists "organizers delete tournament photos" on storage.objects;
drop policy if exists "organizers upload tournament docs" on storage.objects;
drop policy if exists "organizers update tournament docs" on storage.objects;
drop policy if exists "organizers delete tournament docs" on storage.objects;
drop policy if exists "admins upload tournament files" on storage.objects;
drop policy if exists "admins update tournament files" on storage.objects;
drop policy if exists "admins delete tournament files" on storage.objects;
create policy "admins upload tournament files" on storage.objects for insert to authenticated
  with check (bucket_id in ('tournament-photos', 'tournament-docs') and public.is_admin());
create policy "admins update tournament files" on storage.objects for update to authenticated
  using (bucket_id in ('tournament-photos', 'tournament-docs') and public.is_admin())
  with check (bucket_id in ('tournament-photos', 'tournament-docs') and public.is_admin());
create policy "admins delete tournament files" on storage.objects for delete to authenticated
  using (bucket_id in ('tournament-photos', 'tournament-docs') and public.is_admin());

-- 2) Час матчу: доступний і суддям.
create or replace function public.set_match_time(p_match uuid, p_starts_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_organizer() then
    raise exception 'Немає доступу';
  end if;
  update public.matches set starts_at = p_starts_at where id = p_match;
end;
$$;
revoke all on function public.set_match_time(uuid, timestamptz) from public, anon;
grant execute on function public.set_match_time(uuid, timestamptz) to authenticated;

-- 3) Просування переможця. Якщо результат змінили заднім числом, наступні матчі з цією командою скидаються,
--    а переможець і матч за 3 місце оновлюються по всьому ланцюжку.
create or replace function public._advance_from(p_match uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
  n public.matches%rowtype;
  max_round int;
  winner uuid;
  loser uuid;
  old_team uuid;
begin
  select * into m from public.matches where id = p_match;
  if not found or m.stage <> 'playoff' or m.is_third_place then
    return;
  end if;
  select max(round) into max_round from public.matches
    where tournament_id = m.tournament_id and stage = 'playoff';
  if m.round >= max_round then
    return;
  end if;

  winner := null;
  loser := null;
  if m.status = 'finished' and m.home_score is not null and m.away_score is not null and m.home_score <> m.away_score then
    if m.home_score > m.away_score then
      winner := m.home_team_id;
      loser := m.away_team_id;
    else
      winner := m.away_team_id;
      loser := m.home_team_id;
    end if;
  end if;

  select * into n from public.matches
    where tournament_id = m.tournament_id and stage = 'playoff' and not is_third_place
      and round = m.round + 1 and position = m.position / 2
    for update;
  if found then
    old_team := case when m.position % 2 = 0 then n.home_team_id else n.away_team_id end;
    if old_team is distinct from winner then
      if m.position % 2 = 0 then
        update public.matches set home_team_id = winner where id = n.id;
      else
        update public.matches set away_team_id = winner where id = n.id;
      end if;
      if n.status <> 'scheduled' or n.home_score is not null or n.away_score is not null then
        update public.matches set home_score = null, away_score = null, status = 'scheduled' where id = n.id;
      end if;
      perform public._advance_from(n.id);
    end if;
  end if;

  if m.round = max_round - 1 then
    select * into n from public.matches
      where tournament_id = m.tournament_id and stage = 'playoff' and is_third_place
      for update;
    if found then
      old_team := case when m.position % 2 = 0 then n.home_team_id else n.away_team_id end;
      if old_team is distinct from loser then
        if m.position % 2 = 0 then
          update public.matches set home_team_id = loser where id = n.id;
        else
          update public.matches set away_team_id = loser where id = n.id;
        end if;
        if n.status <> 'scheduled' or n.home_score is not null or n.away_score is not null then
          update public.matches set home_score = null, away_score = null, status = 'scheduled' where id = n.id;
        end if;
      end if;
    end if;
  end if;
end;
$$;
revoke all on function public._advance_from(uuid) from public, anon, authenticated;

create or replace function public.set_match_result(p_match uuid, p_home int, p_away int, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
begin
  if not public.is_organizer() then
    raise exception 'Немає доступу';
  end if;
  if p_status not in ('scheduled', 'live', 'finished') then
    raise exception 'Невірний статус матчу';
  end if;
  if p_status = 'scheduled' then
    p_home := null;
    p_away := null;
  elsif p_home is null or p_away is null or p_home < 0 or p_away < 0 then
    raise exception 'Вкажіть рахунок обох команд';
  end if;

  select * into m from public.matches where id = p_match for update;
  if not found then
    raise exception 'Матч не знайдено';
  end if;
  if m.stage = 'playoff' and p_status = 'finished' and p_home = p_away then
    raise exception 'У плей-оф не може бути нічиєї';
  end if;

  update public.matches
    set home_score = p_home, away_score = p_away, status = p_status
    where id = p_match;

  perform public._advance_from(p_match);
end;
$$;
revoke all on function public.set_match_result(uuid, int, int, text) from public, anon;
grant execute on function public.set_match_result(uuid, int, int, text) to authenticated;

-- 4) Керування суддями (лише адміністратор). Обліковий запис спершу створюється в Supabase: Authentication → Users → Add user.
create or replace function public.list_staff()
returns table (user_id uuid, email text, role text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Немає доступу';
  end if;
  return query
    select o.user_id, u.email::text, o.role
    from public.organizers o
    join auth.users u on u.id = o.user_id
    order by o.role, u.email;
end;
$$;

create or replace function public.add_judge(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  if not public.is_admin() then
    raise exception 'Немає доступу';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then
    raise exception 'Користувача з такою поштою не знайдено. Спочатку створіть його в Supabase: Authentication, Users, Add user';
  end if;
  insert into public.organizers (user_id, role) values (uid, 'judge')
    on conflict (user_id) do nothing;
end;
$$;

create or replace function public.remove_judge(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Немає доступу';
  end if;
  delete from public.organizers where user_id = p_user and role = 'judge';
end;
$$;

revoke all on function public.list_staff() from public, anon;
revoke all on function public.add_judge(text) from public, anon;
revoke all on function public.remove_judge(uuid) from public, anon;
grant execute on function public.list_staff() to authenticated;
grant execute on function public.add_judge(text) to authenticated;
grant execute on function public.remove_judge(uuid) to authenticated;
