alter table public.tournaments
  add column if not exists stat_label text not null default 'Голи';

alter table public.matches
  add column if not exists is_third_place boolean not null default false;

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  name text not null,
  stat int not null default 0 check (stat >= 0),
  created_at timestamptz not null default now()
);

create index if not exists players_tournament_idx on public.players (tournament_id);

alter table public.players enable row level security;

drop policy if exists "read players" on public.players;
create policy "read players" on public.players for select
  using (public.is_organizer() or exists (
    select 1 from public.tournaments t where t.id = tournament_id and t.is_published));

drop policy if exists "organizers write players" on public.players;
create policy "organizers write players" on public.players for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

create or replace function public.set_match_result(p_match uuid, p_home int, p_away int, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
  max_round int;
  winner uuid;
  loser uuid;
  next_pos int;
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

  if m.stage = 'playoff' and not m.is_third_place then
    select max(round) into max_round from public.matches
      where tournament_id = m.tournament_id and stage = 'playoff';
    if m.round < max_round then
      winner := null;
      loser := null;
      if p_status = 'finished' then
        if p_home > p_away then
          winner := m.home_team_id;
          loser := m.away_team_id;
        else
          winner := m.away_team_id;
          loser := m.home_team_id;
        end if;
      end if;

      next_pos := m.position / 2;
      if m.position % 2 = 0 then
        update public.matches set home_team_id = winner
          where tournament_id = m.tournament_id and stage = 'playoff'
            and round = m.round + 1 and position = next_pos and not is_third_place;
      else
        update public.matches set away_team_id = winner
          where tournament_id = m.tournament_id and stage = 'playoff'
            and round = m.round + 1 and position = next_pos and not is_third_place;
      end if;

      if m.round = max_round - 1 then
        if m.position % 2 = 0 then
          update public.matches set home_team_id = loser
            where tournament_id = m.tournament_id and stage = 'playoff' and is_third_place;
        else
          update public.matches set away_team_id = loser
            where tournament_id = m.tournament_id and stage = 'playoff' and is_third_place;
        end if;
      end if;
    end if;
  end if;
end;
$$;

revoke all on function public.set_match_result(uuid, int, int, text) from public, anon;
grant execute on function public.set_match_result(uuid, int, int, text) to authenticated;
