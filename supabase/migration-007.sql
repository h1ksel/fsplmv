-- Зміна ролі співробітника: суддя <-> адміністратор. Лише адміністратор; себе змінити не можна.
create or replace function public.set_staff_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Немає доступу';
  end if;
  if p_role not in ('admin', 'judge') then
    raise exception 'Невірна роль';
  end if;
  if p_user = auth.uid() then
    raise exception 'Свою роль змінити не можна';
  end if;
  update public.organizers set role = p_role where user_id = p_user;
end;
$$;

-- Прибрати можна і суддю, і іншого адміністратора, але не себе.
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
  if p_user = auth.uid() then
    raise exception 'Не можна прибрати себе';
  end if;
  delete from public.organizers where user_id = p_user;
end;
$$;

revoke all on function public.set_staff_role(uuid, text) from public, anon;
grant execute on function public.set_staff_role(uuid, text) to authenticated;
