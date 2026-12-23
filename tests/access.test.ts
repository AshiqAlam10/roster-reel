// Runs the real migrations on an in-memory Postgres and tries to break the rules.
import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, it } from 'vitest'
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
