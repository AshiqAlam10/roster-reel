import type { PositionId } from './rubric'

/** What a club keeps about an athlete. There is no date of birth, on purpose. Empty text means not given. */
export interface AthleteDetails {
  jersey: string
  firstName: string
  lastName: string
  position: PositionId
  gradYear: string
  height: string
  contactEmail: string
}

export const emptyAthlete: AthleteDetails = {
  jersey: '', firstName: '', lastName: '', position: 'OH', gradYear: '', height: '', contactEmail: '',
}

// The same limits the database enforces.
export const YEARS = [2024, 2045] as const
export const MAX_NAME = 40

const POSITION_WORDS: Record<PositionId, string[]> = {
  S: ['s', 'setter'],
  OH: ['oh', 'outside', 'outsidehitter', 'ls', 'leftside', 'left'],
  MB: ['mb', 'mh', 'm', 'middle', 'middleblocker', 'middlehitter'],
  OPP: ['opp', 'opposite', 'rs', 'rh', 'rightside', 'right'],
  L: ['l', 'lib', 'libero', 'ds', 'defensivespecialist'],
}

export function readPosition(text: string): PositionId | undefined {
  const word = text.toLowerCase().replace(/[^a-z]/g, '')
  return (Object.keys(POSITION_WORDS) as PositionId[]).find((id) => POSITION_WORDS[id].includes(word))
}

export interface RosterRow {
  line: string
  athlete?: AthleteDetails
  problem?: string
}

/** Reads "number, first, last, position, grad year" lines, typed or pasted from a spreadsheet. */
export function parseRoster(text: string, taken: string[]): RosterRow[] {
  const used = new Set(taken.filter(Boolean))
  return text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line, i) => line.trim() && !(i === 0 && /\b(first|last|name)\b/i.test(line) && !/\d/.test(line)))
    .map((line) => {
      const row = readRow(line, used)
      if (row.athlete?.jersey) used.add(row.athlete.jersey)
      return row
    })
}

function readRow(line: string, used: Set<string>): RosterRow {
  const parts = line.split(line.includes('\t') ? '\t' : ',').map((p) => p.trim())
  while (parts.length > 5 && !parts.at(-1)) parts.pop()
  const bad = (problem: string): RosterRow => ({ line, problem })
  if (parts.length < 4) return bad('Each line needs a number, first name, last name and position.')
  if (parts.length > 5) return bad('This has too many parts. Keep only number, first, last, position and grad year.')

  const [number, firstName, lastName, where, when = ''] = parts
  const jersey = number.replace(/^#/, '')
  if (jersey && !/^\d{1,2}$/.test(jersey)) return bad(`“${number}” isn’t a jersey number from 0 to 99.`)
  if (!firstName) return bad('The first name is missing.')
  if (!lastName) return bad('The last name is missing.')
  if (firstName.length > MAX_NAME || lastName.length > MAX_NAME) return bad(`That name is too long. The limit is ${MAX_NAME} letters.`)
  const position = readPosition(where)
  if (!position) return bad(`“${where}” isn’t a position. Use S, OH, MB, OPP or L.`)
  const digits = when.replace(/^['’]/, '')
  const gradYear = /^\d{2}$/.test(digits) ? `20${digits}` : digits
  if (gradYear && !validYear(gradYear)) return bad(`“${when}” isn’t a graduation year. Write it like 2028.`)
  if (jersey && used.has(jersey)) return bad(`Number ${jersey} is already on this team.`)
  return { line, athlete: { ...emptyAthlete, jersey, firstName, lastName, position, gradYear } }
}

export const validYear = (y: string) => /^\d{4}$/.test(y) && Number(y) >= YEARS[0] && Number(y) <= YEARS[1]

/** Club seasons run from August to July. */
export function seasonOf(date: Date): string {
  const start = date.getFullYear() - (date.getMonth() < 7 ? 1 : 0)
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}
