import { PlainError, TRY_ELSEWHERE } from './problems'
import { SKILLS } from './rubric'
import type { Clip, PositionId } from './rubric'

export interface Profile {
  firstName: string
  lastName: string
  jersey: string
  position: PositionId
  gradYear: string
  height: string
  club: string
  clubColor: string
  contact: string
}

export const reelFileName = (p: Profile, prefix = '') =>
  `${prefix}${p.firstName}-${p.lastName}-reel`.replace(/[^\p{L}\p{N}-]+/gu, '-') + '.mp4'

export interface Source {
  /** name + size, so tags come back when the same file is picked again */
  id: string
  name: string
  file: File
  url: string
  duration: number
  /** Taller than wide, once any rotation is applied. */
  portrait: boolean
}

export const emptyProfile: Profile = {
  firstName: '',
  lastName: '',
  jersey: '',
  position: 'OH',
  gradYear: '',
  height: '',
  club: '',
  clubColor: '#17387f',
  contact: '',
}

/** Keeps only clips that are safe to use. Saved data can be old, damaged or edited by hand. */
export function cleanClips(raw: unknown): Clip[] {
  if (!Array.isArray(raw)) return []
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
  return raw.flatMap((c) => {
    const good =
      c && typeof c.id === 'string' && typeof c.sourceId === 'string' && Object.hasOwn(SKILLS, c.skill) &&
      num(c.start) && num(c.end) && c.start >= 0 && c.end > c.start && [1, 2, 3].includes(c.rating)
    if (!good) return []
    const { id, sourceId, skill, start, end, rating, spot } = c
    // Rounded to keep saved plans small. Nobody can see a hundredth of a second.
    const at = (n: number, places: number) => Number(n.toFixed(places))
    return [{
      id, sourceId, skill, start: at(start, 2), end: at(end, 2), rating,
      ...(num(spot?.x) && num(spot?.y) && { spot: { x: at(spot.x, 3), y: at(spot.y, 3) } }),
    }]
  })
}

const KEY = 'rosterreel:v1'
export interface Saved {
  profile: Profile
  clips: Clip[]
}

export function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw) return { profile: { ...emptyProfile, ...raw.profile }, clips: cleanClips(raw.clips) }
  } catch {
    // Private browsing or damaged data: start fresh.
  }
  return { profile: emptyProfile, clips: [] }
}

export function save(state: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Nothing useful to do; the session still works.
  }
}

export function openSource(file: File): Promise<Source> {
  if (!file.size) return Promise.reject(new PlainError(`${file.name} is empty. If it’s in cloud storage, download it to this device first.`))
  const url = URL.createObjectURL(file)
  return new Promise((resolve, reject) => {
    // Some phones never answer for a file they can't open.
    const timer = setTimeout(() => v.onerror?.(''), 30_000)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => {
      if (!Number.isFinite(v.duration)) return v.onerror?.('')
      clearTimeout(timer)
      if (!v.videoWidth) {
        URL.revokeObjectURL(url)
        return reject(new PlainError(`This browser finds no picture in ${file.name}. If it’s a match video, ${TRY_ELSEWHERE[0].toLowerCase()}${TRY_ELSEWHERE.slice(1)}`))
      }
      const { duration, videoWidth, videoHeight } = v
      resolve({ id: `${file.name}:${file.size}`, name: file.name, file, url, duration, portrait: videoHeight > videoWidth })
    }
    v.onerror = () => {
      clearTimeout(timer)
      URL.revokeObjectURL(url)
      reject(new PlainError(`This browser can’t play ${file.name}. ${TRY_ELSEWHERE}`))
    }
    v.src = url
  })
}

// The sample is an animation (scripts/make_sample.py), not footage of real people.
const SAMPLE_NAME = 'sample-match.mp4'
/** The id openSource() gives the sample, so saved plays can point at it before it's loaded. */
export const SAMPLE_ID = `${SAMPLE_NAME}:1826532`
export const sampleProfile: Profile = {
  firstName: 'Sample',
  lastName: 'Athlete',
  jersey: '7',
  position: 'OH',
  gradYear: '2028',
  height: '5′11″',
  club: 'Demo Volleyball Club',
  clubColor: '#17387f',
  contact: 'coach@example.com',
}

export async function loadSample(): Promise<{ source: Source; clips: Clip[] }> {
  const res = await fetch(`/${SAMPLE_NAME}`)
  if (!res.ok) throw new Error('The sample match didn’t load. Check your connection and try again.')
  const source = await openSource(new File([await res.blob()], SAMPLE_NAME, { type: 'video/mp4' }))
  return { source, clips: sampleClips(source.id) }
}

export function sampleClips(sourceId: string): Clip[] {
  const c = (id: string, skill: Clip['skill'], start: number, end: number, rating: Clip['rating'], x: number, y: number): Clip => ({
    id: `sample-${id}`, sourceId, skill, start, end, rating, spot: { x, y },
  })
  return [
    c('1', 'attack', 11.9, 14.9, 3, 0.3, 0.63),
    c('2', 'block', 17.6, 21, 2, 0.285, 0.635),
    c('3', 'dig', 27.2, 30.6, 3, 0.285, 0.635),
    c('4', 'attack', 30.7, 33.2, 2, 0.305, 0.61),
    c('5', 'serve', 34, 37, 1, 0.285, 0.635),
    c('6', 'receive', 9, 11.9, 2, 0.285, 0.635),
  ]
}
