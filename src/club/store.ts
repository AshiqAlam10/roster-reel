import type { AthleteDetails } from '../lib/roster'
import type { Clip } from '../lib/rubric'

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

export type ReelStatus = 'draft' | 'in_review' | 'approved'

/** One version of an athlete's reel. The video itself is on YouTube; we keep the link and the marked plays. */
export interface Reel {
  id: string
  athleteId: string
  season: string
  status: ReelStatus
  videoUrl?: string
  clips: Clip[]
}

/** More than anyone needs, and safely under the database's size limit for one athlete's plays. */
export const MAX_PLAYS = 150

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

  /** Every reel in the club, newest first. An athlete's first one is the one being worked on. */
  reels(clubId: string): Promise<Reel[]>
  /**
   * Saves an athlete's marked plays to the reel they're working on. Starts a new one if there isn't one,
   * if it's a new season, or if the last one is approved: what the public sees never changes by accident.
   */
  savePlan(athleteId: string, season: string, clips: Clip[]): Promise<void>
}

/** By number, then by name for anyone without one. */
export const byJersey = (a: AthleteDetails, b: AthleteDetails) =>
  (a.jersey ? Number(a.jersey) : 100) - (b.jersey ? Number(b.jersey) : 100) || a.lastName.localeCompare(b.lastName)

/** Can this reel take new plays, or does it need a new version? */
export const isOpenReel = (r: Reel | undefined, season: string): r is Reel => !!r && r.status !== 'approved' && r.season === season
