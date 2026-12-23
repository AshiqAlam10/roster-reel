-- Families and staff invites.
--   1. Removing a guardian ends consent, so a club can never lock it in.
--   2. Accepting an invite says where to go next, and never silently does nothing.
--   3. Directors can see who is on staff. Staff can see who joined for an athlete.

create function public.end_consent_with_guardian() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.relation = 'guardian' then
    update public.consents set revoked_at = now() where athlete_id = old.athlete_id and revoked_at is null;
  end if;
  return old;
end $$;
create trigger guardian_removed after delete on public.athlete_access
  for each row execute function public.end_consent_with_guardian();

drop function public.accept_invite(text);
create function public.accept_invite(token text) returns json
language plpgsql security definer set search_path = '' as $$
declare inv public.invites; me uuid := auth.uid(); had public.athlete_relation;
begin
  if me is null then raise exception 'Sign in first'; end if;
  update public.invites set used_at = now()
  where token_hash = sha256(convert_to(token, 'UTF8')) and used_at is null and expires_at > now()
  returning * into inv;
  if not found then raise exception 'This invite has expired or was already used'; end if;

  if inv.staff_role is not null then
    -- A director link promotes a coach. A coach link never demotes a director.
    insert into public.club_members (club_id, user_id, role) values (inv.club_id, me, inv.staff_role)
    on conflict (club_id, user_id) do update set role = 'director' where excluded.role = 'director';
  else
    -- Staff can't open a guardian link themselves and consent on a family's behalf.
    if inv.relation = 'guardian' and public.is_staff(inv.club_id) then
      raise exception 'Club staff can’t accept a guardian invite from their own club';
    end if;
    select x.relation into had from public.athlete_access x where x.athlete_id = inv.athlete_id and x.user_id = me;
    -- Raising undoes the update above, so the right person can still use the link.
    if had is distinct from inv.relation and had is not null then
      raise exception 'This account is already connected to this athlete. Sign in with a different Google account to use this link';
    end if;
    insert into public.athlete_access (athlete_id, user_id, relation) values (inv.athlete_id, me, inv.relation) on conflict do nothing;
  end if;
  return json_build_object('club_id', inv.club_id, 'athlete_id', inv.athlete_id);
end $$;

create function public.club_staff(club uuid)
returns table (user_id uuid, role public.staff_role, email text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, m.role, u.email::text
  from public.club_members m join auth.users u on u.id = m.user_id
  where m.club_id = club and public.is_director(club)
  order by m.role, m.created_at;
$$;

-- Staff need a guardian's email to check the right person opened the link. An athlete's own email stays hidden.
create function public.athlete_family(athlete uuid)
returns table (user_id uuid, relation public.athlete_relation, email text)
language sql stable security definer set search_path = '' as $$
  select x.user_id, x.relation, case when x.relation = 'guardian' then u.email::text end
  from public.athlete_access x join auth.users u on u.id = x.user_id
  where x.athlete_id = athlete and public.is_athlete_staff(athlete)
  order by x.relation, x.created_at;
$$;

-- New functions are open to everyone by default. Close them, then open what's needed.
revoke execute on function public.end_consent_with_guardian(), public.accept_invite(text), public.club_staff(uuid), public.athlete_family(uuid)
  from public, anon, authenticated;
grant execute on function public.accept_invite(text), public.club_staff(uuid), public.athlete_family(uuid) to authenticated;
