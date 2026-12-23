// The app's real Supabase store against a real Postgres and PostgREST. Run with `npm run test:api`.
// Skipped by `npm test`, because it needs two programs most people don't have. See scripts/api-check.mjs.
import { beforeAll, describe, expect, it } from 'vitest'
import { connect, createSupabaseStore } from '../src/club/supabaseStore'
import { MAX_PLAYS } from '../src/club/store'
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
    expect(saved).toEqual({ ...juno, id: saved.id, clubId: club, teamId: team, shareId: expect.stringMatching(/^[0-9a-f-]{36}$/) })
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
  it('saves plays to the open reel, and starts a new version for a new season', async () => {
    const [athlete] = await director.athletes(club)
    const play = { id: '1', sourceId: 'final.mp4:123', skill: 'dig' as const, start: 1, end: 5, rating: 2 as const, spot: { x: 0.5, y: 0.5 } }
    await director.savePlan(athlete.id, '2026-27', [{ ...play, athleteId: athlete.id }])
    await director.savePlan(athlete.id, '2026-27', [play, { ...play, id: '2' }])
    let reels = await director.reels(club)
    expect(reels).toHaveLength(1)
    expect(reels[0]).toMatchObject({ athleteId: athlete.id, season: '2026-27', status: 'draft', videoUrl: undefined })
    expect(reels[0].clips).toEqual([play, { ...play, id: '2' }])
    await director.savePlan(athlete.id, '2027-28', [play])
    reels = await director.reels(club)
    expect(reels.map((r) => [r.season, r.clips.length])).toEqual([['2027-28', 1], ['2026-27', 2]])
    expect(await stranger.reels(club)).toEqual([])
    await expect(stranger.savePlan(athlete.id, '2026-27', [])).rejects.toThrow(/isn’t allowed/)
  })
  it('takes a family from invite to consent, and shows staff what they need', async () => {
    const [parent, kid, coach] = await Promise.all([signedIn(3), signedIn(4), signedIn(2)])
    const [athlete] = await director.athletes(club)
    expect(await parent.myAthletes()).toEqual([])
    const token = await director.inviteFamily(athlete.id, 'guardian')
    expect(await director.invites(club)).toMatchObject([{ athleteId: athlete.id, as: 'guardian' }])
    expect(await parent.acceptInvite(token)).toEqual({ clubId: club, athleteId: athlete.id })
    await expect(kid.acceptInvite(token)).rejects.toThrow('This invite has expired or was already used.')
    await kid.acceptInvite(await director.inviteFamily(athlete.id, 'athlete'))
    expect(await director.invites(club)).toEqual([])

    const [mine] = await parent.myAthletes()
    expect(mine).toMatchObject({ athlete: { id: athlete.id }, club: { name: 'Harbor Volleyball', color: '#aa0033' }, relation: 'guardian', consentedAt: undefined })
    expect(mine.reels.map((r) => r.season)).toEqual(['2027-28', '2026-27'])
    await expect(kid.setConsent(athlete.id, true)).rejects.toThrow(/Only a parent/)
    await parent.setConsent(athlete.id, true)
    expect((await kid.myAthletes())[0].consentedAt).toBeTruthy()
    expect(await director.consented(club)).toEqual([athlete.id])
    await parent.setConsent(athlete.id, false)
    expect(await director.consented(club)).toEqual([])

    await kid.submitReel(athlete.id, 'https://youtu.be/aB3_-xyz012')
    expect((await director.reels(club))[0]).toMatchObject({ status: 'in_review', videoUrl: 'https://youtu.be/aB3_-xyz012', season: '2027-28' })
    await expect(kid.submitReel(athlete.id, 'https://example.com')).rejects.toThrow(/right format/)

    await coach.acceptInvite(await director.inviteStaff(club, 'coach'))
    expect((await director.staff(club)).map((s) => [s.role, s.email])).toEqual([['director', 'user1@example.com'], ['coach', 'user2@example.com']])
    expect(await coach.staff(club)).toEqual([])
    expect((await coach.family(athlete.id)).map((f) => [f.relation, f.email])).toEqual([['guardian', 'user3@example.com'], ['athlete', undefined]])
    await expect(coach.inviteStaff(club, 'coach')).rejects.toThrow(/Only a director/)

    await parent.setConsent(athlete.id, true)
    await coach.removeFamily(athlete.id, (await coach.family(athlete.id))[0].userId)
    expect(await coach.consented(club)).toEqual([])
    expect(await parent.myAthletes()).toEqual([])
    const unused = await director.inviteStaff(club, 'coach')
    await director.cancelInvite((await director.invites(club))[0].id)
    await expect(stranger.acceptInvite(unused)).rejects.toThrow(/expired/)
    await director.removeStaff(club, (await director.staff(club))[1].userId)
    expect(await coach.clubs()).toEqual([])
  })
  it('puts a page live only after approval and consent, and takes it down again', async () => {
    const parent = await signedIn(3)
    await director.addAthletes(club, team, [{ ...emptyAthlete, firstName: 'Tamsin', lastName: 'Quill', jersey: '4', gradYear: '2029', contactEmail: 'recruiting@example.com' }])
    const mine = async () => (await director.athletes(club)).find((a) => a.firstName === 'Tamsin')!
    const { id, shareId } = await mine()
    const newest = async () => (await director.reels(club)).find((r) => r.athleteId === id)!
    await parent.acceptInvite(await director.inviteFamily(id, 'guardian'))
    await parent.setConsent(id, true)
    const before = await director.waiting(club)
    await parent.submitReel(id, 'https://youtu.be/aB3_-xyz012')
    expect(await director.waiting(club)).toBe(before + 1)
    expect(await stranger.waiting(club)).toBe(0)
    expect(await visitor.publicProfile(shareId)).toBeUndefined()

    const first = await newest()
    await parent.submitReel(id, 'https://youtu.be/zyxwvutsrqp')
    await expect(director.approveReel(first.id, first.videoUrl!)).rejects.toThrow(/changed since you opened it/)
    await expect(parent.approveReel(first.id, 'https://youtu.be/zyxwvutsrqp')).rejects.toThrow(/Only club staff/)
    await director.approveReel(first.id, 'https://youtu.be/zyxwvutsrqp')
    const page = await visitor.publicProfile(shareId)
    expect(page).toEqual({
      firstName: 'Tamsin', lastName: 'Quill', jersey: '4', position: emptyAthlete.position, gradYear: '2029', height: '', contactEmail: 'recruiting@example.com',
      club: { name: 'Harbor Volleyball', color: '#aa0033', logoUrl: undefined }, season: first.season, videoUrl: 'https://youtu.be/zyxwvutsrqp',
    })
    expect(await stranger.publicProfile(shareId)).toEqual(page)

    await director.renewShareLink(id)
    expect(await visitor.publicProfile(shareId)).toBeUndefined()
    const renewed = (await mine()).shareId
    expect(await visitor.publicProfile(renewed)).toEqual(page)
    await parent.setConsent(id, false)
    expect(await visitor.publicProfile(renewed)).toBeUndefined()
    await parent.setConsent(id, true)
    await director.returnReel(first.id)
    expect(await visitor.publicProfile(renewed)).toBeUndefined()
    expect(await visitor.publicProfile('not-a-link')).toBeUndefined()
    await expect(createSupabaseStore(connect('http://127.0.0.1:9', 'x')).publicProfile(renewed)).rejects.toThrow(/can’t be reached/)
  })
  it('has room for the most plays we allow', async () => {
    const [athlete] = await director.athletes(club)
    const plays = Array.from({ length: MAX_PLAYS }, (_, i) => ({
      id: crypto.randomUUID(), sourceId: `Regional championship court ${i} camera 2.mp4:4946880419`, skill: 'receive' as const,
      start: Math.random() * 7000, end: 7000 + Math.random() * 99, rating: 3 as const, spot: { x: Math.random(), y: Math.random() },
    }))
    await director.savePlan(athlete.id, '2027-28', plays)
    expect((await director.reels(club)).find((r) => r.athleteId === athlete.id)!.clips).toHaveLength(MAX_PLAYS)
  })
  it('explains when Supabase can’t be reached', async () => {
    const lost = createSupabaseStore(connect('http://127.0.0.1:9', 'x'))
    await expect(lost.teams(club)).rejects.toThrow(/can’t be reached/)
  })
})
