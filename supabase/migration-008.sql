-- Права суддів (доповнення до migration-006): команди (додавати й перейменовувати), гравці (повністю),
-- назва показника, зміна команд у матчі. Видаляти команди, створювати матчі й сітку може лише адміністратор.

drop policy if exists "organizers insert teams" on public.teams;
drop policy if exists "organizers update teams" on public.teams;
create policy "organizers insert teams" on public.teams for insert to authenticated
  with check (public.is_organizer());
create policy "organizers update teams" on public.teams for update to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

drop policy if exists "organizers insert players" on public.players;
drop policy if exists "organizers delete players" on public.players;
create policy "organizers insert players" on public.players for insert to authenticated
  with check (public.is_organizer());
create policy "organizers delete players" on public.players for delete to authenticated
  using (public.is_organizer());

create or replace function public.set_stat_label(p_tournament uuid, p_label text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_organizer() then
    raise exception 'Немає доступу';
  end if;
  p_label := trim(coalesce(p_label, ''));
  if char_length(p_label) = 0 then
    p_label := 'Голи';
  end if;
  if char_length(p_label) > 40 then
    raise exception 'Назва показника задовга';
  end if;
  update public.tournaments set stat_label = p_label where id = p_tournament;
end;
$$;

create or replace function public.set_match_teams(p_match uuid, p_home uuid, p_away uuid)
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
  select tournament_id into t from public.matches where id = p_match;
  if t is null then
    raise exception 'Матч не знайдено';
  end if;
  if p_home is not null and p_home = p_away then
    raise exception 'Виберіть дві різні команди';
  end if;
  if p_home is not null and not exists (select 1 from public.teams where id = p_home and tournament_id = t) then
    raise exception 'Команда не з цього турніру';
  end if;
  if p_away is not null and not exists (select 1 from public.teams where id = p_away and tournament_id = t) then
    raise exception 'Команда не з цього турніру';
  end if;
  update public.matches set home_team_id = p_home, away_team_id = p_away where id = p_match;
end;
$$;

revoke all on function public.set_stat_label(uuid, text) from public, anon;
revoke all on function public.set_match_teams(uuid, uuid, uuid) from public, anon;
grant execute on function public.set_stat_label(uuid, text) to authenticated;
grant execute on function public.set_match_teams(uuid, uuid, uuid) to authenticated;
