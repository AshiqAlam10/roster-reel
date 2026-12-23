import type { AthleteDetails } from '../lib/roster'

// Everything the club side reads or writes goes through ClubStore. There are two versions:
// supabaseStore.ts for real clubs, and demoStore.ts, which keeps an invented club in memory.

export type StaffRole = 'director' | 'coach'

export interface Club {
  id: string
  name: string
  color: string
  logoUrl?: string
}
export interface MyClub extends Club {
  role: StaffRole
}
export interface Team {
  id: string
  clubId: string
  name: string
  season: string
}
export interface Athlete extends AthleteDetails {
  id: string
  clubId: string
  teamId?: string
}

export interface ClubStore {
  readonly demo: boolean

  /** The signed-in person's email, or nothing when signed out. */
  who(): Promise<string | undefined>
  onSignInChange(changed: () => void): () => void
  /** Sends the person to Google, then back to the page they're on. */
  signIn(): Promise<void>
  signOut(): Promise<void>

  /** Clubs this person works for. */
  clubs(): Promise<MyClub[]>
  createClub(name: string): Promise<string>
  updateClub(id: string, change: { name: string; color: string }): Promise<void>
  /** Leave out the image to remove the logo. */
  setLogo(clubId: string, image?: Blob): Promise<void>

  teams(clubId: string): Promise<Team[]>
  addTeam(clubId: string, name: string, season: string): Promise<string>
  updateTeam(id: string, change: { name: string; season: string }): Promise<void>
  /** Athletes stay in the club, without a team. */
  removeTeam(id: string): Promise<void>

  athletes(clubId: string): Promise<Athlete[]>
  addAthletes(clubId: string, teamId: string | undefined, list: AthleteDetails[]): Promise<void>
  updateAthlete(id: string, change: AthleteDetails & { teamId?: string }): Promise<void>
  /** Deletes the athlete and everything stored about them. */
  removeAthlete(id: string): Promise<void>
}

/** By number, then by name for anyone without one. */
export const byJersey = (a: AthleteDetails, b: AthleteDetails) =>
  (a.jersey ? Number(a.jersey) : 100) - (b.jersey ? Number(b.jersey) : 100) || a.lastName.localeCompare(b.lastName)
