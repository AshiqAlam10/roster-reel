import { PlainError } from '../lib/problems'
import { emptyAthlete, seasonOf } from '../lib/roster'
import type { AthleteDetails } from '../lib/roster'
import type { Athlete, ClubStore, MyClub, Team } from './store'

// An invented club with invented athletes, kept in memory. Reloading the page starts it again.
// The numbers match the blue team in the animated sample match, so it can be tagged for real.

export const DEMO_CLUB = 'saltmarsh'
const NOBODY = 'That isn’t in the demo any more. Reload the page to start the demo again.'

const player = (jersey: string, firstName: string, lastName: string, position: Athlete['position'], gradYear: string, height: string): AthleteDetails => ({
  ...emptyAthlete, jersey, firstName, lastName, position, gradYear, height, contactEmail: 'recruiting@example.com',
})

export function createDemoStore(): ClubStore {
  const season = seasonOf(new Date())
  const clubs: MyClub[] = [{ id: DEMO_CLUB, name: 'Saltmarsh Demo VBC', color: '#17387f', role: 'director' }]
  const teams: Team[] = [
    { id: 'blue', clubId: DEMO_CLUB, name: '16 Blue', season },
    { id: 'white', clubId: DEMO_CLUB, name: '14 White', season },
  ]
  const place = (teamId: string, list: AthleteDetails[]): Athlete[] => list.map((a) => ({ ...a, id: `${teamId}-${a.jersey}`, clubId: DEMO_CLUB, teamId }))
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

  const find = <T extends { id: string }>(list: T[], id: string): T => {
    const hit = list.find((x) => x.id === id)
    if (!hit) throw new PlainError(NOBODY)
    return hit
  }
  const newId = () => crypto.randomUUID()
  const uniqueTeam = (clubId: string, name: string, season: string, except?: string) => {
    if (teams.some((t) => t.id !== except && t.clubId === clubId && t.name === name && t.season === season))
      throw new PlainError(`There’s already a team called ${name} in ${season}.`)
  }

  return {
    demo: true,
    who: async () => 'director@example.com',
    onSignInChange: () => () => {},
    signIn: async () => {},
    signOut: async () => {},

    clubs: async () => clubs.map((c) => ({ ...c })),
    async createClub(name) {
      if (clubs.length >= 3) throw new PlainError('You can run up to 3 clubs.')
      const id = newId()
      clubs.push({ id, name, color: '#17387f', role: 'director' })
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
    addAthletes: async (clubId, teamId, list) => void athletes.push(...list.map((a) => ({ ...a, id: newId(), clubId, teamId }))),
    updateAthlete: async (id, change) => void Object.assign(find(athletes, id), change),
    async removeAthlete(id) {
      athletes = athletes.filter((a) => a.id !== id)
    },
  }
}
