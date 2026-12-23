import { clock } from './time'
import { SKILLS } from './rubric'
import type { Clip } from './rubric'

/** An error whose message is already written for the person using the app. */
export class PlainError extends Error {}

export class StalledError extends Error {}

export const TRY_ELSEWHERE = 'Try it in an up-to-date Chrome or Safari, or convert it to an H.264 MP4 with a free app such as HandBrake.'

export const playName = (clip: Clip, index: number) => `play ${index + 1} (${SKILLS[clip.skill].label} from ${clock(clip.start)})`

interface Context {
  /** The page was in the background, or the screen was off, at some point during the export. */
  wasHidden: boolean
  /** Which play was being drawn, from playName(). */
  at?: string
}

/** Turns whatever the browser threw during an export into what happened and what to do about it. */
export function explainExport(e: unknown, { wasHidden, at }: Context): string {
  if (e instanceof PlainError) return e.message
  const name = e instanceof Error ? e.name : ''
  const text = e instanceof Error ? e.message : ''

  if (name === 'NotReadableError' || name === 'NotFoundError')
    return 'The match video can’t be read any more. It may have been moved, renamed or deleted. Add it again in the Footage step.'
  if (e instanceof RangeError || name === 'QuotaExceededError' || /memory|allocation/i.test(text))
    return 'This device ran out of memory. Close other apps and browser tabs, or remove a few plays, then try again.'
  if (wasHidden)
    return 'The export stopped because you left this page or the screen turned off. Your plays are safe. Try again and keep this page open until it finishes.'
  if (e instanceof StalledError)
    return 'The export got stuck. Close other apps and browser tabs, then try again.'
  if (at)
    return `The export stopped at ${at}. That part of the video may be damaged. Try again, and if it stops there again, remove that play.`
  return 'The reel couldn’t be finished. Try again. If it keeps happening, restart your browser.'
}
