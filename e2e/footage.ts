// Makes awkward test videos out of the animated sample. Needs ffmpeg on the PATH.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

const DIR = 'node_modules/.cache/rosterreel-footage'
export const SAMPLE = 'public/sample-match.mp4'
mkdirSync(DIR, { recursive: true })

/** Several test workers can ask at once, so each writes its own file and then moves it into place. */
function once(name: string, write: (path: string) => void) {
  const path = `${DIR}/${name}`
  if (!existsSync(path)) {
    const mine = `${DIR}/${process.pid}-${name}`
    write(mine)
    renameSync(mine, path)
  }
  return path
}
const ffmpeg = (...args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])

export const portrait = () => once('portrait.mp4', (out) => ffmpeg('-i', SAMPLE, '-t', '12', '-vf', 'crop=404:720', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out))
/** Stored sideways with a note to turn it, which is how phones save upright video. */
export const turned = () => once('turned.mp4', (out) => ffmpeg('-display_rotation', '90', '-i', SAMPLE, '-t', '12', '-c', 'copy', out))
/** A codec browsers don't play. */
export const oldCodec = () => once('old-codec.mp4', (out) => ffmpeg('-i', SAMPLE, '-t', '3', '-c:v', 'mpeg4', out))
export const soundOnly = () => once('sound-only.mp4', (out) => ffmpeg('-f', 'lavfi', '-i', 'sine=duration=3', out))
/** A copy that stopped halfway. */
export const cutOff = () => once('cut-off.mp4', (out) => writeFileSync(out, readFileSync(SAMPLE).subarray(0, 900_000)))
export const empty = () => once('empty.mp4', (out) => writeFileSync(out, ''))
/** Two hours, by playing the sample over and over. */
export const twoHours = () => once('two-hours.mp4', (out) => ffmpeg('-stream_loop', '189', '-i', SAMPLE, '-c', 'copy', out))
