-- Судді можуть працювати з сіткою: створювати й видаляти матчі та сітку, видаляти команди.
-- Турніри (створення, публікація, видалення), фото, файли, посилання й доступ залишаються лише в адміністратора.

drop policy if exists "admins write matches" on public.matches;
drop policy if exists "organizers write matches" on public.matches;
create policy "organizers write matches" on public.matches for all to authenticated
  using (public.is_organizer()) with check (public.is_organizer());

drop policy if exists "organizers delete teams" on public.teams;
create policy "organizers delete teams" on public.teams for delete to authenticated
  using (public.is_organizer());
