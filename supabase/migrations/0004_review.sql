-- Review.
--   1. An athlete has at most one approved reel, so taking it down can't bring an older one back.
--   2. Staff approve the link they looked at. If a family changed it in the meantime, approval fails.

update public.reels r set status = 'draft'
where r.status = 'approved' and exists (
  select 1 from public.reels n where n.athlete_id = r.athlete_id and n.status = 'approved' and (n.updated_at, n.id) > (r.updated_at, r.id));

create unique index one_approved_reel on public.reels (athlete_id) where status = 'approved';

create function public.approve_reel(reel uuid, seen_url text) returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  select r.athlete_id into who from public.reels r where r.id = reel;
  if who is null or not public.is_athlete_staff(who) then raise exception 'Only club staff can approve a reel'; end if;
  update public.reels set status = 'draft' where athlete_id = who and status = 'approved' and id <> reel;
  update public.reels set status = 'approved' where id = reel and status = 'in_review' and video_url = seen_url;
  -- Raising also puts the older approved reel back.
  if not found then raise exception 'This reel changed since you opened it. Reload the page and watch it again'; end if;
end $$;

revoke execute on function public.approve_reel(uuid, text) from public, anon, authenticated;
grant execute on function public.approve_reel(uuid, text) to authenticated;
