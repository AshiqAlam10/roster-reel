// The app's real Supabase store against a real Postgres and PostgREST. Run with `npm run test:api`.
// Skipped by `npm test`, because it needs two programs most people don't have. See scripts/api-check.mjs.
import { beforeAll, describe, expect, it } from 'vitest'
import { connect, createSupabaseStore } from '../src/club/supabaseStore'
import type { ClubStore } from '../src/club/store'
import { emptyAthlete } from '../src/lib/roster'

const { API_URL, API_PEOPLE } = process.env
const people = JSON.parse(API_PEOPLE ?? '{}') as Record<string, string>

async function signedIn(n: number): Promise<ClubStore> {
  const db = connect(API_URL!, 'sb_publishable_local')
  await db.auth.setSession({ access_token: people[n], refresh_token: 'none' })
  return createSupabaseStore(db)
}

describe.skipIf(!API_URL)('the Supabase store', () => {
  let director: ClubStore, stranger: ClubStore, visitor: ClubStore, club: string, team: string
  beforeAll(async () => {
    director = await signedIn(1)
    stranger = await signedIn(5)
    visitor = createSupabaseStore(connect(API_URL!, 'sb_publishable_local'))
    club = await director.createClub('Harbor VBC')
    team = await director.addTeam(club, '16 Blue', '2026-27')
  })

  it('knows who is signed in', async () => {
    expect(await director.who()).toBe('user1@example.com')
    expect(await visitor.who()).toBeUndefined()
    expect(await visitor.clubs()).toEqual([])
  })
  it('creates and edits a club', async () => {
    await director.updateClub(club, { name: 'Harbor Volleyball', color: '#aa0033' })
    expect(await director.clubs()).toEqual([{ id: club, name: 'Harbor Volleyball', color: '#aa0033', logoUrl: undefined, role: 'director' }])
  })
  it('adds, edits, moves and deletes athletes', async () => {
    const juno = { ...emptyAthlete, jersey: '7', firstName: 'Juno', lastName: 'Marlowick', position: 'OH' as const, gradYear: '2028' }
    await director.addAthletes(club, team, [juno, { ...emptyAthlete, firstName: 'Wren', lastName: 'Castellow', position: 'L' }])
    const list = await director.athletes(club)
    expect(list).toHaveLength(2)
    const saved = list.find((a) => a.firstName === 'Juno')!
    expect(saved).toEqual({ ...juno, id: saved.id, clubId: club, teamId: team })
    await director.updateAthlete(saved.id, { ...juno, height: '5′11″', teamId: undefined })
    expect((await director.athletes(club)).find((a) => a.id === saved.id)).toMatchObject({ height: '5′11″', teamId: undefined })
    await director.removeAthlete(saved.id)
    expect(await director.athletes(club)).toHaveLength(1)
  })
  it('adds a pasted list all together or not at all', async () => {
    const before = (await director.athletes(club)).length
    const bad = { ...emptyAthlete, firstName: 'A', lastName: 'B', jersey: '999' }
    await expect(director.addAthletes(club, team, [{ ...bad, jersey: '5' }, bad])).rejects.toThrow(/right format/)
    expect(await director.athletes(club)).toHaveLength(before)
  })
  it('explains a duplicate team', async () => {
    await expect(director.addTeam(club, '16 Blue', '2026-27')).rejects.toThrow(/already exists/)
  })
  it('keeps athletes when their team is removed', async () => {
    const id = await director.addTeam(club, 'Short lived', '2026-27')
    await director.updateTeam(id, { name: 'Renamed', season: '2026-27' })
    await director.addAthletes(club, id, [{ ...emptyAthlete, firstName: 'Left', lastName: 'Behind' }])
    await director.removeTeam(id)
    expect((await director.athletes(club)).find((a) => a.firstName === 'Left')!.teamId).toBeUndefined()
    expect((await director.teams(club)).map((t) => t.name)).toEqual(['16 Blue'])
  })
  it('shows another account nothing, and says so when it tries to change things', async () => {
    expect(await stranger.clubs()).toEqual([])
    expect(await stranger.teams(club)).toEqual([])
    expect(await stranger.athletes(club)).toEqual([])
    await expect(stranger.updateClub(club, { name: 'Taken', color: '#000000' })).rejects.toThrow(/can’t change it/)
    await expect(stranger.removeTeam(team)).rejects.toThrow(/can’t change it/)
    await expect(stranger.addTeam(club, 'Mine now', '2026-27')).rejects.toThrow(/isn’t allowed/)
    await expect(visitor.teams(club)).rejects.toThrow(/isn’t allowed|signed out/)
  })
  it('passes on messages written in the database', async () => {
    await director.createClub('Two')
    await director.createClub('Three')
    await expect(director.createClub('Four')).rejects.toThrow('You can run up to 3 clubs.')
  })
  it('explains when Supabase can’t be reached', async () => {
    const lost = createSupabaseStore(connect('http://127.0.0.1:9', 'x'))
    await expect(lost.teams(club)).rejects.toThrow(/can’t be reached/)
  })
})
