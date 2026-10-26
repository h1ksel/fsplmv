-- Голосування глядачів за переможця матчу.
-- Глядач входить через Google (звичайний обліковий запис Supabase без запису в organizers), тож прав в адмінці не має.
-- Голос можна віддати лише за себе, лише поки матч не розпочато, і змінити до початку матчу.

create table if not exists public.match_votes (
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

create index if not exists match_votes_match_idx on public.match_votes (match_id);

alter table public.match_votes enable row level security;

revoke all on public.match_votes from anon, authenticated;
grant select on public.match_votes to authenticated;

-- Бачити можна лише власні голоси; писати напряму не можна (лише через функції нижче).
drop policy if exists "read own votes" on public.match_votes;
create policy "read own votes" on public.match_votes for select to authenticated
  using (user_id = auth.uid());

-- Підрахунок голосів по турніру: лише для опублікованих турнірів (або для організаторів).
-- Рахуються лише голоси за команди, які зараз у цьому матчі (якщо сітка змінилась, старі голоси не рахуються).
create or replace function public.tournament_votes(p_tournament uuid)
returns table (match_id uuid, team_id uuid, votes bigint)
language sql
stable
security definer
set search_path = public
as $$
  select v.match_id, v.team_id, count(*)::bigint
  from public.match_votes v
  join public.matches m on m.id = v.match_id
  join public.tournaments t on t.id = m.tournament_id
  where m.tournament_id = p_tournament
    and v.team_id in (m.home_team_id, m.away_team_id)
    and (t.is_published or public.is_organizer())
  group by v.match_id, v.team_id
$$;

create or replace function public.cast_vote(p_match uuid, p_team uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m record;
begin
  if auth.uid() is null then
    raise exception 'Спершу увійдіть';
  end if;
  select ma.id, ma.status, ma.home_team_id, ma.away_team_id, t.is_published
    into m
    from public.matches ma
    join public.tournaments t on t.id = ma.tournament_id
    where ma.id = p_match;
  if not found or not (m.is_published or public.is_organizer()) then
    raise exception 'Матч не знайдено';
  end if;
  if m.status <> 'scheduled' then
    raise exception 'Голосування за цей матч закрите';
  end if;
  if p_team is null or p_team not in (m.home_team_id, m.away_team_id) then
    raise exception 'Обрана команда не грає в цьому матчі';
  end if;
  insert into public.match_votes (match_id, user_id, team_id)
    values (p_match, auth.uid(), p_team)
    on conflict (match_id, user_id) do update set team_id = excluded.team_id, created_at = now();
end;
$$;

create or replace function public.clear_vote(p_match uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Спершу увійдіть';
  end if;
  delete from public.match_votes v
  using public.matches m
  where v.match_id = p_match and v.user_id = auth.uid() and m.id = v.match_id and m.status = 'scheduled';
end;
$$;

revoke all on function public.tournament_votes(uuid) from public;
revoke all on function public.cast_vote(uuid, uuid) from public, anon;
revoke all on function public.clear_vote(uuid) from public, anon;
grant execute on function public.tournament_votes(uuid) to anon, authenticated;
grant execute on function public.cast_vote(uuid, uuid) to authenticated;
grant execute on function public.clear_vote(uuid) to authenticated;
