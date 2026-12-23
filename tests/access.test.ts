// Runs the real migrations on an in-memory Postgres and tries to break the rules.
import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { openDatabase } from './database'

let db: PGlite
const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`
const [director, coach, parent, athlete, stranger] = [1, 2, 3, 4, 5].map(id)
const YT = 'https://youtu.be/abcdefghijk'

/** Runs SQL the way Supabase's API would: as a signed-in user, or as anon when user is null. */
async function as<T = Record<string, unknown>>(user: string | null, sql: string, args: unknown[] = []): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.user', $1, true)`, [user ?? ''])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    return (await tx.query<T>(sql, args)).rows
  })
}

let club: string, other: string, kid: string, share: string, reel: string
const profile = async () => (await as<{ p: any }>(null, 'select public.get_public_profile($1) p', [share]))[0]?.p ?? null

beforeAll(async () => {
  db = await openDatabase()
  await db.exec(`insert into auth.users select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'user' || g || '@example.com' from generate_series(1, 5) g;`)

  club = (await as<any>(director, `select public.create_club('Harbor VBC') v`))[0].v
  other = (await as<any>(stranger, `select public.create_club('Rival VBC') v`))[0].v
  const a = (await as<any>(director, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'Maya', 'O', 'L') returning id, share_id`, [club]))[0]
  kid = a.id
  share = a.share_id
  const join = async (who: string, sql: string, args: unknown[]) => {
    const { t } = (await as<any>(director, sql, args))[0]
    await as(who, 'select public.accept_invite($1)', [t])
  }
  await join(coach, `select public.invite_staff($1, 'coach') t`, [club])
  await join(parent, `select public.invite_family($1, 'guardian') t`, [kid])
  await join(athlete, `select public.invite_family($1, 'athlete') t`, [kid])
  reel = (await as<any>(athlete, `insert into reels (athlete_id, season, video_url) values ($1, '2026-27', $2) returning id`, [kid, YT]))[0].id
})

it('hides a club from other clubs and from visitors', async () => {
  expect(await as(stranger, 'select * from athletes')).toEqual([])
  expect((await as(stranger, 'select * from clubs')).length).toBe(1)
  await expect(as(null, 'select * from athletes')).rejects.toThrow(/permission denied/)
})

it('lets families see only their own athlete', async () => {
  await as(coach, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'Someone', 'Else', 'S')`, [club])
  expect((await as(coach, 'select id from athletes')).length).toBe(2)
  expect((await as(parent, 'select id from athletes')).length).toBe(1)
})

it('blocks writing into another club', async () => {
  await expect(as(stranger, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'X', 'Y', 'S')`, [club])).rejects.toThrow(/row-level security/)
  await expect(as(director, 'update athletes set club_id = $1 where id = $2', [other, kid])).rejects.toThrow(/row-level security/)
  const team = (await as<any>(stranger, `insert into teams (club_id, name, season) values ($1, '17s', '2026-27') returning id`, [other]))[0].id
  await expect(as(director, 'update athletes set team_id = $1 where id = $2', [team, kid])).rejects.toThrow(/foreign key/)
})

it('does not let families approve their own reel', async () => {
  await expect(as(athlete, `update reels set status = 'approved' where id = $1`, [reel])).rejects.toThrow(/row-level security/)
})

it('publishes only with staff approval and guardian consent', async () => {
  expect(await profile()).toBeNull()
  await as(coach, `update reels set status = 'approved' where id = $1`, [reel])
  expect(await profile()).toBeNull()
  for (const who of [director, coach, athlete, stranger])
    await expect(as(who, `select public.set_consent($1, true, 'v1')`, [kid])).rejects.toThrow(/Only a parent/)
  await expect(as(director, `insert into consents (athlete_id, wording_version) values ($1, 'v1')`, [kid])).rejects.toThrow(/permission denied/)
  await as(parent, `select public.set_consent($1, true, 'v1')`, [kid])
  expect((await profile()).reel.video_url).toBe(YT)
  await as(parent, `select public.set_consent($1, false, 'v1')`, [kid])
  expect(await profile()).toBeNull()
})

it('does not let staff take a guardian invite', async () => {
  const { t } = (await as<any>(director, `select public.invite_family($1, 'guardian') t`, [kid]))[0]
  await expect(as(coach, 'select public.accept_invite($1)', [t])).rejects.toThrow(/guardian invite/)
})

it('uses each invite once and never shows its hash', async () => {
  const { t } = (await as<any>(director, `select public.invite_staff($1, 'coach') t`, [club]))[0]
  await as(coach, 'select public.accept_invite($1)', [t])
  await expect(as(stranger, 'select public.accept_invite($1)', [t])).rejects.toThrow(/already used/)
  await expect(as(coach, `select public.invite_staff($1, 'director')`, [club])).rejects.toThrow(/Only a director/)
  await expect(as(director, 'select token_hash from invites')).rejects.toThrow(/permission denied/)
})

it('rejects links that are not YouTube', async () => {
  await expect(as(coach, `update reels set video_url = 'javascript:alert(1)' where id = $1`, [reel])).rejects.toThrow(/check constraint/)
})

it('lets only directors upload their own club logo', async () => {
  const put = (who: string, c: string) => as(who, `insert into storage.objects values ('logos', $1)`, [`${c}/logo.png`])
  await put(director, club)
  await expect(put(coach, club)).rejects.toThrow(/row-level security/)
  await expect(put(director, other)).rejects.toThrow(/row-level security/)
})

it('gives visitors exactly one function and no tables, and leaves no table without row security', async () => {
  const open = await db.query<{ name: string }>(`
    select p.proname as name from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')`)
  expect(open.rows.map((r) => r.name)).toEqual(['get_public_profile'])
  const tables = await db.query<{ name: string; secured: boolean; visitor: boolean }>(`
    select c.relname as name, c.relrowsecurity as secured,
      has_table_privilege('anon', c.oid, 'select, insert, update, delete') as visitor
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'm')`)
  expect(tables.rows.length).toBeGreaterThan(7)
  expect(tables.rows.filter((t) => !t.secured || t.visitor)).toEqual([])
})

describe('families and staff', () => {
  const token = async (who: string, sql: string, args: unknown[]) => (await as<any>(who, sql, args))[0].t as string
  const guardianLink = () => token(director, `select public.invite_family($1, 'guardian') t`, [kid])
  const accept = async (who: string, t: string) => (await as<any>(who, 'select public.accept_invite($1) r', [t]))[0].r
  const consent = async () => (await as<any>(coach, 'select 1 from consents where athlete_id = $1 and revoked_at is null', [kid])).length

  it('ends consent when the club removes a guardian, so it can’t be locked in', async () => {
    await as(coach, `update reels set status = 'approved' where id = $1`, [reel])
    await as(parent, `select public.set_consent($1, true, 'v1')`, [kid])
    expect(await profile()).not.toBeNull()
    await as(coach, 'delete from athlete_access where athlete_id = $1 and user_id = $2', [kid, parent])
    expect(await profile()).toBeNull()
    expect(await consent()).toBe(0)
    await expect(as(parent, `select public.set_consent($1, true, 'v1')`, [kid])).rejects.toThrow(/Only a parent/)
    expect(await as(parent, 'select id from athletes')).toEqual([])
    // A new link puts them back, but doesn't bring the old consent with it.
    expect(await accept(parent, await guardianLink())).toEqual({ club_id: club, athlete_id: kid })
    expect(await consent()).toBe(0)
  })

  it('ends consent when a guardian’s account is deleted', async () => {
    await as(parent, `select public.set_consent($1, true, 'v1')`, [kid])
    await db.query('begin')
    await db.query('delete from auth.users where id = $1', [parent])
    expect((await db.query('select 1 from consents where athlete_id = $1 and revoked_at is null', [kid])).rows).toEqual([])
    await db.query('rollback')
    expect(await consent()).toBe(1)
  })

  it('lets an athlete with consent be deleted, with everything about them', async () => {
    const other = (await as<any>(coach, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'Gone', 'Soon', 'S') returning id`, [club]))[0].id
    await accept(parent, await token(coach, `select public.invite_family($1, 'guardian') t`, [other]))
    await as(parent, `select public.set_consent($1, true, 'v1')`, [other])
    await as(coach, `insert into reels (athlete_id, season) values ($1, '2026-27')`, [other])
    await as(coach, 'delete from athletes where id = $1', [other])
    for (const table of ['consents', 'reels', 'athlete_access', 'invites'])
      expect((await db.query(`select 1 from ${table} where athlete_id = $1`, [other])).rows).toEqual([])
  })

  it('doesn’t let an athlete’s own account become their guardian, or use up the link', async () => {
    const t = await guardianLink()
    await expect(accept(athlete, t)).rejects.toThrow(/already connected/)
    await expect(as(athlete, `select public.set_consent($1, true, 'v1')`, [kid])).rejects.toThrow(/Only a parent/)
    expect((await accept(stranger, t)).athlete_id).toBe(kid)
    await as(coach, 'delete from athlete_access where user_id = $1', [stranger])
  })

  it('refuses expired, cancelled and made-up links', async () => {
    const old = await guardianLink()
    await db.exec(`update invites set expires_at = now() - interval '1 minute' where used_at is null`)
    await expect(accept(stranger, old)).rejects.toThrow(/expired/)
    const cancelled = await guardianLink()
    await expect(as(parent, 'delete from invites returning id')).resolves.toEqual([])
    await as(coach, 'delete from invites where used_at is null')
    await expect(accept(stranger, cancelled)).rejects.toThrow(/expired/)
    await expect(accept(stranger, 'f'.repeat(64))).rejects.toThrow(/expired/)
    await expect(as(null, `select public.accept_invite('x')`)).rejects.toThrow(/permission denied/)
  })

  it('lets a director promote a coach with a new link, and never demotes anyone', async () => {
    const role = async (who: string) => (await as<any>(director, 'select role from club_members where club_id = $1 and user_id = $2', [club, who]))[0]?.role
    await accept(director, await token(director, `select public.invite_staff($1, 'coach') t`, [club]))
    expect(await role(director)).toBe('director')
    await accept(coach, await token(director, `select public.invite_staff($1, 'director') t`, [club]))
    expect(await role(coach)).toBe('director')
    await as(director, 'delete from club_members where club_id = $1 and user_id = $2', [club, coach])
    expect(await as(coach, 'select id from athletes')).toEqual([])
    await accept(coach, await token(director, `select public.invite_staff($1, 'coach') t`, [club]))
    expect(await role(coach)).toBe('coach')
  })

  it('shows staff emails only to that club’s directors', async () => {
    const list = await as<any>(director, 'select * from public.club_staff($1)', [club])
    expect(list.map((s) => [s.role, s.email])).toEqual([['director', 'user1@example.com'], ['coach', 'user2@example.com']])
    for (const who of [coach, parent, athlete, stranger])
      expect(await as(who, 'select * from public.club_staff($1)', [club])).toEqual([])
    await expect(as(null, 'select * from public.club_staff($1)', [club])).rejects.toThrow(/permission denied/)
  })

  it('shows staff who joined for an athlete, but never the athlete’s own email', async () => {
    const list = await as<any>(coach, 'select * from public.athlete_family($1)', [kid])
    expect(list.map((f) => [f.relation, f.email]).sort()).toEqual([['athlete', null], ['guardian', 'user3@example.com']])
    for (const who of [parent, athlete, stranger])
      expect(await as(who, 'select * from public.athlete_family($1)', [kid])).toEqual([])
    await expect(as(null, 'select * from public.athlete_family($1)', [kid])).rejects.toThrow(/permission denied/)
  })

  it('doesn’t let families touch invites, access or another family’s reels', async () => {
    await expect(as(parent, `select public.invite_family($1, 'guardian')`, [kid])).rejects.toThrow(/Only club staff/)
    await expect(as(parent, `insert into athlete_access (athlete_id, user_id, relation) values ($1, $2, 'guardian')`, [kid, stranger])).rejects.toThrow(/permission denied/)
    expect(await as(parent, 'delete from athlete_access returning athlete_id')).toEqual([])
    expect(await as(parent, `update athletes set contact_email = 'me@example.com' where id = $1 returning id`, [kid])).toEqual([])
    const other = (await as<any>(coach, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'Not', 'Yours', 'S') returning id`, [club]))[0].id
    await expect(as(parent, `insert into reels (athlete_id, season) values ($1, '2026-27')`, [other])).rejects.toThrow(/row-level security/)
    await expect(as(parent, `insert into reels (athlete_id, season, status, video_url) values ($1, '2026-27', 'approved', $2)`, [kid, YT])).rejects.toThrow(/row-level security/)
    const draft = (await as<any>(parent, `insert into reels (athlete_id, season, video_url) values ($1, '2026-27', $2) returning id`, [kid, YT]))[0].id
    await expect(as(parent, 'update reels set athlete_id = $1 where id = $2', [other, draft])).rejects.toThrow(/row-level security/)
    await as(coach, 'delete from reels where id = $1', [draft])
  })
})

describe('review and the public page', () => {
  const OTHER = 'https://youtu.be/zyxwvutsrqp'
  let girl: string, link: string
  const page = async () => (await as<{ p: any }>(null, 'select public.get_public_profile($1) p', [link]))[0]?.p ?? null
  const send = async (url: string) =>
    (await as<any>(parent, `insert into reels (athlete_id, season, status, video_url) values ($1, '2026-27', 'in_review', $2) returning id`, [girl, url]))[0].id as string
  const approve = (who: string, id: string, url: string) => as(who, 'select public.approve_reel($1, $2)', [id, url])

  beforeAll(async () => {
    const a = (await as<any>(coach, `insert into athletes (club_id, first_name, last_name, position) values ($1, 'Rae', 'Review', 'OH') returning id, share_id`, [club]))[0]
    girl = a.id
    link = a.share_id
    const { t } = (await as<any>(coach, `select public.invite_family($1, 'guardian') t`, [girl]))[0]
    await as(parent, 'select public.accept_invite($1)', [t])
    await as(parent, `select public.set_consent($1, true, 'v1')`, [girl])
  })

  it('approves only the exact link staff looked at', async () => {
    const id = await send(YT)
    await as(parent, 'update reels set video_url = $1 where id = $2', [OTHER, id])
    await expect(approve(coach, id, YT)).rejects.toThrow(/changed/)
    expect(await page()).toBeNull()
    await approve(coach, id, OTHER)
    expect((await page()).reel.video_url).toBe(OTHER)
  })

  it('doesn’t let families, other clubs or visitors approve', async () => {
    const id = await send(YT)
    for (const who of [parent, stranger]) await expect(approve(who, id, YT)).rejects.toThrow(/Only club staff/)
    await expect(as(null, 'select public.approve_reel($1, $2)', [id, YT])).rejects.toThrow(/permission denied/)
    // The approved one is still up while the new one waits.
    expect((await page()).reel.video_url).toBe(OTHER)
  })

  it('keeps one approved reel, so taking it down never brings an old one back', async () => {
    const [{ id }] = await as<any>(coach, `select id from reels where athlete_id = $1 and status = 'in_review'`, [girl])
    await approve(coach, id, YT)
    expect((await as<any>(coach, `select id from reels where athlete_id = $1 and status = 'approved'`, [girl])).map((r) => r.id)).toEqual([id])
    const older = (await as<any>(coach, `select id from reels where athlete_id = $1 and status = 'draft'`, [girl]))[0].id
    await expect(as(coach, `update reels set status = 'approved' where id = $1`, [older])).rejects.toThrow(/one_approved_reel/)
    await as(coach, `update reels set status = 'draft' where id = $1`, [id])
    expect(await page()).toBeNull()
    await expect(approve(coach, id, YT)).rejects.toThrow(/changed/)
    await as(coach, `update reels set status = 'in_review' where id = $1`, [id])
    await approve(coach, id, YT)
    expect(await page()).not.toBeNull()
  })

  it('doesn’t let a family change a reel once it is approved', async () => {
    expect(await as(parent, 'update reels set video_url = $1 where athlete_id = $2 and status = $3 returning id', [OTHER, girl, 'approved'])).toEqual([])
    expect((await page()).reel.video_url).toBe(YT)
  })

  it('lets staff replace the public link, which kills the old one', async () => {
    const old = link
    for (const who of [parent, stranger]) expect(await as(who, 'update athletes set share_id = gen_random_uuid() where id = $1 returning id', [girl])).toEqual([])
    link = (await as<any>(coach, 'update athletes set share_id = gen_random_uuid() where id = $1 returning share_id', [girl]))[0].share_id
    expect(link).not.toBe(old)
    expect(await page()).not.toBeNull()
    expect((await as<any>(null, 'select public.get_public_profile($1) p', [old]))[0]?.p ?? null).toBeNull()
  })

  it('shows visitors nothing private', async () => {
    const text = JSON.stringify(await page())
    for (const secret of [girl, club, parent, 'user3@example.com', 'share_id', 'clip_plan', 'team']) expect(text).not.toContain(secret)
    for (const table of ['athletes', 'reels', 'clubs', 'consents']) await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/)
  })
})
