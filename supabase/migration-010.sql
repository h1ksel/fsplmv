-- Роль «власник» (owner): один на сайт, недоторканний.
-- Власник має всі права адміністратора. Лише власник призначає й знімає адміністраторів.
-- Адміністратор керує лише суддями. Ніхто, крім SQL Editor, не може змінити чи прибрати власника.

-- 1) Роль owner + лише один власник
alter table public.organizers drop constraint if exists organizers_role_check;
alter table public.organizers add constraint organizers_role_check check (role in ('admin', 'judge', 'owner'));
create unique index if not exists organizers_single_owner on public.organizers ((true)) where role = 'owner';

-- 2) is_admin() тепер включає власника, is_owner() — лише його
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.organizers where user_id = auth.uid() and role in ('admin', 'owner'))
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.organizers where user_id = auth.uid() and role = 'owner')
$$;

revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- 3) Захист на рівні таблиці: з додатку (коли є auth.uid()) рядок власника не змінити й не видалити,
--    і нікого не зробити власником. З SQL Editor (auth.uid() порожній) це можна: так передають власність.
create or replace function public.guard_owner_row()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    if old.role = 'owner' then
      raise exception 'Власника видалити не можна';
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.role = 'owner' then
    raise exception 'Власника змінити не можна';
  end if;
  if new.role = 'owner' then
    raise exception 'Призначити власника можна лише в SQL Editor';
  end if;
  return new;
end;
$$;

drop trigger if exists organizers_guard_owner on public.organizers;
create trigger organizers_guard_owner
  before insert or update or delete on public.organizers
  for each row execute function public.guard_owner_row();

-- 4) Керування персоналом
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
    order by case o.role when 'owner' then 0 when 'admin' then 1 else 2 end, u.email;
end;
$$;

-- Змінити роль адміністратор <-> суддя може лише власник
create or replace function public.set_staff_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_owner() then
    raise exception 'Призначати й знімати адміністраторів може лише власник';
  end if;
  if p_role not in ('admin', 'judge') then
    raise exception 'Невірна роль';
  end if;
  if p_user = auth.uid() then
    raise exception 'Свою роль змінити не можна';
  end if;
  if exists (select 1 from public.organizers where user_id = p_user and role = 'owner') then
    raise exception 'Власника змінити не можна';
  end if;
  update public.organizers set role = p_role where user_id = p_user;
end;
$$;

-- Прибрати суддю може адміністратор, прибрати адміністратора — лише власник. Власника — ніхто.
create or replace function public.remove_judge(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target text;
begin
  if not public.is_admin() then
    raise exception 'Немає доступу';
  end if;
  if p_user = auth.uid() then
    raise exception 'Не можна прибрати себе';
  end if;
  select role into target from public.organizers where user_id = p_user;
  if target is null then
    return;
  end if;
  if target = 'owner' then
    raise exception 'Власника прибрати не можна';
  end if;
  if target = 'admin' and not public.is_owner() then
    raise exception 'Прибрати адміністратора може лише власник';
  end if;
  delete from public.organizers where user_id = p_user;
end;
$$;

revoke all on function public.list_staff() from public, anon;
revoke all on function public.set_staff_role(uuid, text) from public, anon;
revoke all on function public.remove_judge(uuid) from public, anon;
grant execute on function public.list_staff() to authenticated;
grant execute on function public.set_staff_role(uuid, text) to authenticated;
grant execute on function public.remove_judge(uuid) to authenticated;

-- 5) Призначити власника (замініть пошту, якщо потрібно)
update public.organizers set role = 'owner'
where user_id = (select id from auth.users where lower(email) = 'hikselpro@gmail.com' limit 1)
  and not exists (select 1 from public.organizers where role = 'owner');
