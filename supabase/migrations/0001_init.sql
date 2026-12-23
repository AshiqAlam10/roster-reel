-- RosterReel: clubs, rosters, consent, reels.
-- Rules this file enforces (see docs/SPEC.md):
--   1. Nobody outside a club can read its roster.
--   2. A reel is public only when club staff approved it AND a guardian's consent is active.
--   3. Consent can only be given or withdrawn by a guardian, never by club staff.
--   4. No date of birth and no raw footage is ever stored.

create type public.staff_role as enum ('director', 'coach');
create type public.athlete_relation as enum ('guardian', 'athlete');
create type public.court_position as enum ('S', 'OH', 'MB', 'OPP', 'L');
create type public.reel_status as enum ('draft', 'in_review', 'approved');

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  brand_color text not null default '#17387f' check (brand_color ~ '^#[0-9a-f]{6}$'),
  logo_path text,
  created_at timestamptz not null default now()
);

create table public.club_members (
  club_id uuid not null references public.clubs on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.staff_role not null,
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create index on public.club_members (user_id);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  season text not null check (char_length(season) between 4 and 12),
  created_at timestamptz not null default now(),
  unique (id, club_id),
  unique (club_id, name, season)
);

create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs on delete cascade,
  team_id uuid,
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name text not null check (char_length(last_name) between 1 and 40),
  jersey text check (jersey ~ '^[0-9]{1,2}$'),
  position public.court_position not null,
  grad_year int check (grad_year between 2024 and 2045),
  height text check (char_length(height) <= 12),
  contact_email text check (char_length(contact_email) <= 200),
  -- Long random value used in the shareable link. Rotate it to kill an old link.
  share_id uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- An athlete can only be on a team from the same club.
  foreign key (team_id, club_id) references public.teams (id, club_id) on delete set null (team_id)
);
create index on public.athletes (club_id);

create table public.athlete_access (
  athlete_id uuid not null references public.athletes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  relation public.athlete_relation not null,
  created_at timestamptz not null default now(),
  primary key (athlete_id, user_id)
);
create index on public.athlete_access (user_id);

-- One row per grant. Withdrawing sets revoked_at, so there is always a history.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes on delete cascade,
  granted_by uuid references auth.users on delete set null,
  wording_version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index one_active_consent on public.consents (athlete_id) where revoked_at is null;

create table public.reels (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes on delete cascade,
  season text not null check (char_length(season) between 4 and 12),
  status public.reel_status not null default 'draft',
  -- An unlisted YouTube link. Video files are not stored here.
  video_url text check (video_url ~ '^https://(www\.)?(youtube\.com/watch\?v=|youtu\.be/)[A-Za-z0-9_-]{11}$'),
  -- Tags only (skill, start, end, rating), so next season starts from this plan.
  clip_plan jsonb not null default '[]' check (jsonb_typeof(clip_plan) = 'array' and pg_column_size(clip_plan) < 65536),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'approved' or video_url is not null)
);
create index on public.reels (athlete_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs on delete cascade,
  athlete_id uuid references public.athletes on delete cascade,
  staff_role public.staff_role,
  relation public.athlete_relation,
  token_hash bytea not null unique,
  created_by uuid references auth.users on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  created_at timestamptz not null default now(),
  -- Either a staff invite or an athlete invite, never both.
  check ((staff_role is not null and athlete_id is null and relation is null)
      or (staff_role is null and athlete_id is not null and relation is not null))
);
create index on public.invites (club_id);

-- Permission helpers. security definer, so policies don't recurse into each other.
create function public.is_staff(club uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.club_members m where m.club_id = club and m.user_id = (select auth.uid()));
$$;

create function public.is_director(club uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.club_members m
                 where m.club_id = club and m.user_id = (select auth.uid()) and m.role = 'director');
$$;

create function public.is_athlete_staff(athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.athletes a where a.id = athlete and public.is_staff(a.club_id));
$$;

create function public.is_family(athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.athlete_access x where x.athlete_id = athlete and x.user_id = (select auth.uid()));
$$;

create function public.is_guardian(athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.athlete_access x
                 where x.athlete_id = athlete and x.user_id = (select auth.uid()) and x.relation = 'guardian');
$$;

-- Row level security
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.teams enable row level security;
alter table public.athletes enable row level security;
alter table public.athlete_access enable row level security;
alter table public.consents enable row level security;
alter table public.reels enable row level security;
alter table public.invites enable row level security;

create policy "staff and families read their club" on public.clubs for select to authenticated
  using (public.is_staff(id) or exists (
    select 1 from public.athlete_access x join public.athletes a on a.id = x.athlete_id
    where a.club_id = clubs.id and x.user_id = (select auth.uid())));
create policy "directors edit their club" on public.clubs for update to authenticated
  using (public.is_director(id)) with check (public.is_director(id));

create policy "staff read staff" on public.club_members for select to authenticated using (public.is_staff(club_id));
create policy "directors remove other staff" on public.club_members for delete to authenticated
  using (public.is_director(club_id) and user_id <> (select auth.uid()));

create policy "staff manage teams" on public.teams for all to authenticated
  using (public.is_staff(club_id)) with check (public.is_staff(club_id));

create policy "staff manage athletes" on public.athletes for all to authenticated
  using (public.is_staff(club_id)) with check (public.is_staff(club_id));
create policy "families read their athlete" on public.athletes for select to authenticated using (public.is_family(id));

create policy "staff and self read access" on public.athlete_access for select to authenticated
  using (user_id = (select auth.uid()) or public.is_athlete_staff(athlete_id));
create policy "staff remove access" on public.athlete_access for delete to authenticated
  using (public.is_athlete_staff(athlete_id));

create policy "staff and family read consent" on public.consents for select to authenticated
  using (public.is_athlete_staff(athlete_id) or public.is_family(athlete_id));
-- Writing consent goes through set_consent() only.

create policy "staff manage reels" on public.reels for all to authenticated
  using (public.is_athlete_staff(athlete_id)) with check (public.is_athlete_staff(athlete_id));
create policy "family read reels" on public.reels for select to authenticated using (public.is_family(athlete_id));
create policy "family add drafts" on public.reels for insert to authenticated
  with check (public.is_family(athlete_id) and status <> 'approved');
create policy "family edit unapproved reels" on public.reels for update to authenticated
  using (public.is_family(athlete_id) and status <> 'approved')
  with check (public.is_family(athlete_id) and status <> 'approved');

create policy "staff read invites" on public.invites for select to authenticated using (public.is_staff(club_id));
create policy "staff cancel invites" on public.invites for delete to authenticated using (public.is_staff(club_id));

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger reels_touch before update on public.reels for each row execute function public.touch_updated_at();

-- Actions the app calls with supabase.rpc()
create function public.create_club(club_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if (select count(*) from public.club_members where user_id = me and role = 'director') >= 3 then
    raise exception 'You can run up to 3 clubs';
  end if;
  insert into public.clubs (name) values (trim(club_name)) returning id into new_id;
  insert into public.club_members values (new_id, me, 'director');
  return new_id;
end $$;

-- Returns the secret token once. Only its hash is stored.
create function public.invite_staff(club uuid, as_role public.staff_role) returns text
language plpgsql security definer set search_path = '' as $$
declare token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_director(club) then raise exception 'Only a director can invite staff'; end if;
  insert into public.invites (club_id, staff_role, token_hash, created_by)
  values (club, as_role, sha256(convert_to(token, 'UTF8')), auth.uid());
  return token;
end $$;

create function public.invite_family(athlete uuid, as_relation public.athlete_relation) returns text
language plpgsql security definer set search_path = '' as $$
declare token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_athlete_staff(athlete) then raise exception 'Only club staff can invite families'; end if;
  insert into public.invites (club_id, athlete_id, relation, token_hash, created_by)
  select a.club_id, a.id, as_relation, sha256(convert_to(token, 'UTF8')), auth.uid()
  from public.athletes a where a.id = athlete;
  return token;
end $$;

create function public.accept_invite(token text) returns void
language plpgsql security definer set search_path = '' as $$
declare inv public.invites; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  update public.invites set used_at = now()
  where token_hash = sha256(convert_to(token, 'UTF8')) and used_at is null and expires_at > now()
  returning * into inv;
  if not found then raise exception 'This invite has expired or was already used'; end if;
  if inv.staff_role is not null then
    insert into public.club_members values (inv.club_id, me, inv.staff_role) on conflict do nothing;
  else
    -- Staff can't open a guardian link themselves and consent on a family's behalf.
    if inv.relation = 'guardian' and public.is_staff(inv.club_id) then
      raise exception 'Club staff can’t accept a guardian invite from their own club';
    end if;
    insert into public.athlete_access values (inv.athlete_id, me, inv.relation) on conflict do nothing;
  end if;
end $$;

create function public.set_consent(athlete uuid, allow boolean, wording text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_guardian(athlete) then raise exception 'Only a parent or guardian can change this'; end if;
  if allow then
    insert into public.consents (athlete_id, granted_by, wording_version) values (athlete, auth.uid(), wording)
    on conflict (athlete_id) where revoked_at is null do nothing;
  else
    update public.consents set revoked_at = now() where athlete_id = athlete and revoked_at is null;
  end if;
end $$;

-- The only thing an anonymous visitor can call. Returns nothing unless both approvals are in place.
create function public.get_public_profile(share uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'first_name', a.first_name, 'last_name', a.last_name, 'jersey', a.jersey, 'position', a.position,
    'grad_year', a.grad_year, 'height', a.height, 'contact_email', a.contact_email,
    'club', json_build_object('name', c.name, 'brand_color', c.brand_color, 'logo_path', c.logo_path),
    'reel', json_build_object('season', r.season, 'video_url', r.video_url))
  from public.athletes a
  join public.clubs c on c.id = a.club_id
  join public.consents k on k.athlete_id = a.id and k.revoked_at is null
  join lateral (select * from public.reels where athlete_id = a.id and status = 'approved'
                order by updated_at desc limit 1) r on true
  where a.share_id = share;
$$;

-- Explicit API permissions: start from nothing, then open what is needed.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to authenticated;
revoke select on public.invites from authenticated;
grant select (id, club_id, athlete_id, staff_role, relation, expires_at, used_at, created_at), delete on public.invites to authenticated;
grant update (name, brand_color, logo_path) on public.clubs to authenticated;
grant delete on public.club_members, public.athlete_access to authenticated;
grant insert, update, delete on public.teams, public.athletes, public.reels to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.touch_updated_at() from authenticated;
grant execute on function public.get_public_profile(uuid) to anon;
