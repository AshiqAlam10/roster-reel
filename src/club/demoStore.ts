import { PlainError } from '../lib/problems'
import { SAMPLE_ID, cleanClips, sampleClips } from '../lib/project'
import { emptyAthlete, seasonOf } from '../lib/roster'
import type { AthleteDetails } from '../lib/roster'
import type { Clip } from '../lib/rubric'
import { isOpenReel } from './store'
import type { Athlete, ClubStore, FamilyMember, Invite, MyClub, Reel, StaffMember, Team } from './store'

// An invented club with invented athletes, kept in memory. Reloading the page starts it again.
// The numbers match the blue team in the animated sample match, so it can be tagged for real.

export const DEMO_CLUB = 'saltmarsh'
const ME = 'director@example.com'
const PARENT = 'parent'
/** Stands in for a family's YouTube link. The demo never opens YouTube: it plays our own animation instead. */
export const DEMO_VIDEO = 'https://youtu.be/demo'
const NOBODY = 'That isn’t in the demo any more. Reload the page to start the demo again.'

const player = (jersey: string, firstName: string, lastName: string, position: Athlete['position'], gradYear: string, height: string): AthleteDetails => ({
  ...emptyAthlete, jersey, firstName, lastName, position, gradYear, height, contactEmail: 'recruiting@example.com',
})

export function createDemoStore(): ClubStore {
  const newId = () => crypto.randomUUID()
  const season = seasonOf(new Date())
  const clubs: MyClub[] = [{ id: DEMO_CLUB, name: 'Saltmarsh Demo VBC', color: '#17387f', role: 'director' }]
  const teams: Team[] = [
    { id: 'blue', clubId: DEMO_CLUB, name: '16 Blue', season },
    { id: 'white', clubId: DEMO_CLUB, name: '14 White', season },
  ]
  const place = (teamId: string, list: AthleteDetails[]): Athlete[] => list.map((a) => ({ ...a, id: `${teamId}-${a.jersey}`, clubId: DEMO_CLUB, teamId, shareId: newId() }))
  let athletes: Athlete[] = [
    ...place('blue', [
      player('1', 'Wren', 'Castellow', 'L', '2028', '5′5″'),
      player('2', 'Odile', 'Fennimarsh', 'OPP', '2028', '5′11″'),
      player('4', 'Tamsin', 'Quillfeather', 'OH', '2029', '5′10″'),
      player('7', 'Juno', 'Marlowick', 'OH', '2028', '5′11″'),
      player('9', 'Bryn', 'Oakhollow', 'MB', '2028', '6′1″'),
      player('11', 'Saffi', 'Lindenby', 'S', '2027', '5′9″'),
      player('14', 'Isolde', 'Thackerby', 'MB', '2029', '6′0″'),
      player('17', 'Pia', 'Rookwater', 'OH', '2028', '5′8″'),
    ]),
    ...place('white', [
      player('3', 'Marnie', 'Copperfold', 'S', '2031', '5′4″'),
      player('8', 'Etta', 'Windlestone', 'OH', '2031', '5′6″'),
      player('12', 'Lark', 'Pemberfield', 'L', '2030', '5′2″'),
    ]),
  ]

  // A few plays are already marked, so there's something to make a reel from. The rest are left to tag.
  const play = (skill: Clip['skill'], start: number, end: number): Clip => ({ id: newId(), sourceId: SAMPLE_ID, skill, start, end, rating: 2 })
  const draft = (athleteId: string, clips: Clip[]): Reel => ({ id: newId(), athleteId, season, status: 'draft', clips })
  // Newest first.
  let reels: Reel[] = [
    // Saffi's is waiting for review, and Juno's page is already live.
    { ...draft('blue-11', [play('set', 3.6, 8.2), play('set', 9.4, 14.2), play('set', 22.4, 27)]), status: 'in_review', videoUrl: DEMO_VIDEO },
    { ...draft('blue-7', sampleClips(SAMPLE_ID)), status: 'approved', videoUrl: DEMO_VIDEO },
    draft('blue-2', [play('attack', 4.6, 8.8)]),
  ]

  const staff: (StaffMember & { clubId: string })[] = [
    { clubId: DEMO_CLUB, userId: 'director', role: 'director', email: ME },
    { clubId: DEMO_CLUB, userId: 'coach', role: 'coach', email: 'coach@example.com' },
  ]
  const invites: (Invite & { clubId: string; token: string })[] = []
  // The visitor plays both sides: the director on club pages, and this parent on family pages.
  let family: (FamilyMember & { athleteId: string })[] = [
    { athleteId: 'blue-7', userId: PARENT, relation: 'guardian', email: 'parent@example.com' },
    { athleteId: 'blue-7', userId: 'juno', relation: 'athlete' },
    { athleteId: 'blue-17', userId: PARENT, relation: 'guardian', email: 'parent@example.com' },
    { athleteId: 'blue-11', userId: 'other-parent', relation: 'guardian', email: 'another.parent@example.com' },
  ]
  /** Athlete id to the date consent was given. */
  const consents = new Map<string, string>([['blue-11', new Date().toISOString()], ['blue-7', new Date().toISOString()]])

  function invite(clubId: string, as: Invite['as'], athleteId?: string) {
    const token = (newId() + newId()).replaceAll('-', '')
    invites.push({ id: newId(), clubId, as, athleteId, token, expiresAt: new Date(Date.now() + 14 * 86_400_000).toISOString() })
    return token
  }

  const find = <T extends { id: string }>(list: T[], id: string): T => {
    const hit = list.find((x) => x.id === id)
    if (!hit) throw new PlainError(NOBODY)
    return hit
  }
  const uniqueTeam = (clubId: string, name: string, season: string, except?: string) => {
    if (teams.some((t) => t.id !== except && t.clubId === clubId && t.name === name && t.season === season))
      throw new PlainError(`There’s already a team called ${name} in ${season}.`)
  }

  return {
    demo: true,
    who: async () => ME,
    onSignInChange: () => () => {},
    signIn: async () => {},
    signOut: async () => {},

    clubs: async () => clubs.map((c) => ({ ...c })),
    async createClub(name) {
      if (clubs.length >= 3) throw new PlainError('You can run up to 3 clubs.')
      const id = newId()
      clubs.push({ id, name, color: '#17387f', role: 'director' })
      staff.push({ clubId: id, userId: 'director', role: 'director', email: ME })
      return id
    },
    updateClub: async (id, change) => void Object.assign(find(clubs, id), change),
    async setLogo(clubId, image) {
      const club = find(clubs, clubId)
      if (club.logoUrl) URL.revokeObjectURL(club.logoUrl)
      club.logoUrl = image && URL.createObjectURL(image)
    },

    teams: async (clubId) => teams.filter((t) => t.clubId === clubId).map((t) => ({ ...t })),
    async addTeam(clubId, name, season) {
      uniqueTeam(clubId, name, season)
      const id = newId()
      teams.push({ id, clubId, name, season })
      return id
    },
    async updateTeam(id, change) {
      const team = find(teams, id)
      uniqueTeam(team.clubId, change.name, change.season, id)
      Object.assign(team, change)
    },
    async removeTeam(id) {
      teams.splice(teams.indexOf(find(teams, id)), 1)
      athletes = athletes.map((a) => (a.teamId === id ? { ...a, teamId: undefined } : a))
    },

    athletes: async (clubId) => athletes.filter((a) => a.clubId === clubId).map((a) => ({ ...a })),
    addAthletes: async (clubId, teamId, list) => void athletes.push(...list.map((a) => ({ ...a, id: newId(), clubId, teamId, shareId: newId() }))),
    updateAthlete: async (id, change) => void Object.assign(find(athletes, id), change),
    async removeAthlete(id) {
      athletes = athletes.filter((a) => a.id !== id)
      reels = reels.filter((r) => r.athleteId !== id)
      family = family.filter((f) => f.athleteId !== id)
      consents.delete(id)
    },

    async reels(clubId) {
      const mine = new Set(athletes.filter((a) => a.clubId === clubId).map((a) => a.id))
      return structuredClone(reels.filter((r) => mine.has(r.athleteId)))
    },
    async savePlan(athleteId, season, clips) {
      find(athletes, athleteId)
      const latest = reels.find((r) => r.athleteId === athleteId)
      if (isOpenReel(latest, season)) latest.clips = cleanClips(clips)
      else reels = [{ id: newId(), athleteId, season, status: 'draft', clips: cleanClips(clips) }, ...reels]
    },
    async submitReel(athleteId, videoUrl) {
      find(athletes, athleteId)
      const latest = reels.find((r) => r.athleteId === athleteId)
      if (latest && latest.status !== 'approved') Object.assign(latest, { videoUrl, status: 'in_review' })
      else reels = [{ id: newId(), athleteId, season: latest?.season ?? season, status: 'in_review', videoUrl, clips: structuredClone(latest?.clips ?? []) }, ...reels]
    },

    async waiting(clubId) {
      const mine = new Set(athletes.filter((a) => a.clubId === clubId).map((a) => a.id))
      return reels.filter((r) => mine.has(r.athleteId) && r.status === 'in_review').length
    },
    async approveReel(id, seenUrl) {
      const reel = find(reels, id)
      if (reel.status !== 'in_review' || reel.videoUrl !== seenUrl) throw new PlainError('This reel changed since you opened it. Reload the page and watch it again.')
      for (const r of reels) if (r.athleteId === reel.athleteId && r.status === 'approved') r.status = 'draft'
      reel.status = 'approved'
    },
    returnReel: async (id) => void (find(reels, id).status = 'draft'),
    renewShareLink: async (athleteId) => void (find(athletes, athleteId).shareId = newId()),
    async publicProfile(shareId) {
      const a = athletes.find((x) => x.shareId === shareId)
      const reel = a && consents.has(a.id) && reels.find((r) => r.athleteId === a.id && r.status === 'approved')
      if (!a || !reel) return undefined
      const { name, color, logoUrl } = find(clubs, a.clubId)
      const { firstName, lastName, jersey, position, gradYear, height, contactEmail } = a
      return { firstName, lastName, jersey, position, gradYear, height, contactEmail, club: { name, color, logoUrl }, season: reel.season, videoUrl: reel.videoUrl! }
    },

    staff: async (clubId) => staff.filter((s) => s.clubId === clubId).map((s) => ({ ...s })),
    removeStaff: async (clubId, userId) => void staff.splice(staff.findIndex((s) => s.clubId === clubId && s.userId === userId), 1),
    invites: async (clubId) => invites.filter((i) => i.clubId === clubId).map(({ id, athleteId, as, expiresAt }) => ({ id, athleteId, as, expiresAt })),
    cancelInvite: async (id) => void invites.splice(invites.indexOf(find(invites, id)), 1),
    inviteStaff: async (clubId, role) => invite(clubId, role),
    inviteFamily: async (athleteId, relation) => invite(find(athletes, athleteId).clubId, relation, athleteId),
    family: async (athleteId) => family.filter((f) => f.athleteId === athleteId).map(({ userId, relation, email }) => ({ userId, relation, email })),
    async removeFamily(athleteId, userId) {
      if (family.some((f) => f.athleteId === athleteId && f.userId === userId && f.relation === 'guardian')) consents.delete(athleteId)
      family = family.filter((f) => !(f.athleteId === athleteId && f.userId === userId))
    },
    consented: async (clubId) => athletes.filter((a) => a.clubId === clubId && consents.has(a.id)).map((a) => a.id),

    async acceptInvite(token) {
      const inv = invites.find((i) => i.token === token)
      if (!inv) throw new PlainError('This invite has expired or was already used.')
      if (inv.as === 'director' || inv.as === 'coach') {
        staff.push({ clubId: inv.clubId, userId: newId(), role: inv.as, email: 'new.coach@example.com' })
      } else {
        const had = family.find((f) => f.athleteId === inv.athleteId && f.userId === PARENT)
        if (had && had.relation !== inv.as) throw new PlainError('This account is already connected to this athlete. Sign in with a different Google account to use this link.')
        if (!had) family.push({ athleteId: inv.athleteId!, userId: PARENT, relation: inv.as, email: inv.as === 'guardian' ? 'parent@example.com' : undefined })
      }
      invites.splice(invites.indexOf(inv), 1)
      return { clubId: inv.clubId, athleteId: inv.athleteId }
    },
    myAthletes: async () =>
      structuredClone(family.filter((f) => f.userId === PARENT).map((f) => {
        const athlete = find(athletes, f.athleteId)
        return {
          athlete, club: find(clubs, athlete.clubId), relation: f.relation, consentedAt: consents.get(athlete.id), reels: reels.filter((r) => r.athleteId === athlete.id),
        }
      })),
    async setConsent(athleteId, allow) {
      if (!family.some((f) => f.athleteId === athleteId && f.userId === PARENT && f.relation === 'guardian')) throw new PlainError('Only a parent or guardian can change this.')
      if (!allow) consents.delete(athleteId)
      else if (!consents.has(athleteId)) consents.set(athleteId, new Date().toISOString())
    },
  }
}
