import type { AthleteDetails } from './roster'
import { POSITIONS } from './rubric'

/** Stored with every consent, so we know which wording someone agreed to. Change it whenever the wording below or the list changes. */
export const CONSENT_VERSION = '2026-12-23'

interface Fact {
  label: string
  /** The fields of get_public_profile() this covers. A test checks that nothing public is missing from this list. */
  shows: string[]
  value: (a: AthleteDetails, clubName: string) => string
}

export const PUBLIC_FACTS: Fact[] = [
  { label: 'Name', shows: ['first_name', 'last_name'], value: (a) => `${a.firstName} ${a.lastName}` },
  { label: 'Jersey number', shows: ['jersey'], value: (a) => a.jersey },
  { label: 'Position', shows: ['position'], value: (a) => POSITIONS[a.position].label },
  { label: 'Graduation year', shows: ['grad_year'], value: (a) => a.gradYear },
  { label: 'Height', shows: ['height'], value: (a) => a.height },
  { label: 'Contact email', shows: ['contact_email'], value: (a) => a.contactEmail },
  { label: 'Club', shows: ['club.name', 'club.brand_color', 'club.logo_path'], value: (_, clubName) => `${clubName}, with its logo and color` },
  { label: 'Reel', shows: ['reel.season', 'reel.video_url'], value: () => 'The YouTube video the club approves, and its season' },
]
