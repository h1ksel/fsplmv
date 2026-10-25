create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sport text not null default '',
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'finished')),
  format text not null default 'playoff' check (format in ('playoff', 'groups', 'groups-playoff')),
  season text not null default '',
  start_date date,
  end_date date,
  description text not null default '',
  allows_draws boolean not null default false,
  diff_label text not null default 'Різниця м’ячів',
  is_published boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  stage text not null check (stage in ('group', 'playoff')),
  round int not null,
  position int not null,
  home_team_id uuid references public.teams(id) on delete set null,
  away_team_id uuid references public.teams(id) on delete set null,
  home_score int,
  away_score int,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished')),
  starts_at timestamp,
  unique (tournament_id, stage, round, position)
);

create table public.organizers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.organizers where user_id = auth.uid())
$$;

alter table public.tournaments enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;
alter table public.organizers enable row level security;

create policy "read tournaments" on public.tournaments for select
  using (is_published or public.is_organizer());
create policy "read teams" on public.teams for select
  using (public.is_organizer() or exists (
    select 1 from public.tournaments t where t.id = tournament_id and t.is_published));
create policy "read matches" on public.matches for select
  using (public.is_organizer() or exists (
    select 1 from public.tournaments t where t.id = tournament_id and t.is_published));
create policy "read own organizer row" on public.organizers for select
  using (user_id = auth.uid());

create policy "organizers write tournaments" on public.tournaments for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());
create policy "organizers write teams" on public.teams for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());
create policy "organizers write matches" on public.matches for all to authenticated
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

  if m.stage = 'playoff' then
    select max(round) into max_round from public.matches
      where tournament_id = m.tournament_id and stage = 'playoff';
    if m.round < max_round then
      winner := null;
      if p_status = 'finished' then
        winner := case when p_home > p_away then m.home_team_id else m.away_team_id end;
      end if;
      next_pos := m.position / 2;
      if m.position % 2 = 0 then
        update public.matches set home_team_id = winner
          where tournament_id = m.tournament_id and stage = 'playoff'
            and round = m.round + 1 and position = next_pos;
      else
        update public.matches set away_team_id = winner
          where tournament_id = m.tournament_id and stage = 'playoff'
            and round = m.round + 1 and position = next_pos;
      end if;
    end if;
  end if;
end;
$$;

revoke all on function public.set_match_result(uuid, int, int, text) from public, anon;
grant execute on function public.set_match_result(uuid, int, int, text) to authenticated;
