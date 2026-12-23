import {
  ALL_FORMATS, BlobSource, BufferTarget, CanvasSink, CanvasSource, Input, Mp4OutputFormat, Output, Quality, canEncodeVideo,
} from 'mediabunny'
import type { InputVideoTrack } from 'mediabunny'
import { POSITIONS, SKILLS, clipSeconds } from './rubric'
import type { Clip } from './rubric'
import type { Profile, Source } from './project'
import { inkOn } from './color'

// Everything here runs in the visitor's browser. No frame is sent to a server.

export const W = 1280
export const H = 720
const FPS = 30
const TITLE_S = 3
const END_S = 4
const FREEZE_S = 1.2
/** ~2.5 Mbps keeps a 3-minute reel near 55 MB. */
const QUALITY = new Quality({ bitrate: 2_500_000 })

export async function canRender(): Promise<boolean> {
  return (
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoDecoder !== 'undefined' &&
    (await canEncodeVideo('avc', { width: W, height: H, quality: QUALITY }))
  )
}

export const reelSeconds = (clips: Clip[]) =>
  TITLE_S + END_S + clips.reduce((n, c) => n + clipSeconds(c) + (c.spot ? FREEZE_S : 0), 0)

const font = (weight: number, px: number, wide = false) =>
  `${weight} ${wide ? 'expanded ' : ''}${px}px "Archivo Variable", system-ui, sans-serif`

type Ctx = CanvasRenderingContext2D

function fitText(ctx: Ctx, text: string, x: number, y: number, maxWidth: number, weight: number, px: number, wide = false) {
  let size = px
  do ctx.font = font(weight, size, wide)
  while (ctx.measureText(text).width > maxWidth && (size -= 2) > 14)
  ctx.fillText(text, x, y)
}

function drawLogo(ctx: Ctx, logo: ImageBitmap, x: number, y: number, box: number) {
  const s = Math.min(box / logo.width, box / logo.height)
  ctx.drawImage(logo, x + (box - logo.width * s) / 2, y + (box - logo.height * s) / 2, logo.width * s, logo.height * s)
}

const fullName = (p: Profile) => `${p.firstName} ${p.lastName}`.trim()

function drawTitle(ctx: Ctx, p: Profile, logo?: ImageBitmap) {
  const ink = inkOn(p.clubColor)
  ctx.fillStyle = p.clubColor
  ctx.fillRect(0, 0, W, H)
  // Court lines: the net and the attack line, seen from above.
  ctx.globalAlpha = 0.22
  ctx.fillStyle = ink
  ctx.fillRect(0, 150, W, 6)
  ctx.fillRect(0, 262, W, 4)
  ctx.globalAlpha = 1
  if (logo) drawLogo(ctx, logo, 72, 36, 96)
  ctx.fillStyle = ink
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  fitText(ctx, p.club, logo ? 190 : 72, 98, 900, 600, 34)
  if (p.jersey) {
    ctx.textAlign = 'right'
    ctx.font = font(850, 300, true)
    ctx.fillText(p.jersey, W - 64, H - 72)
    ctx.textAlign = 'left'
  }
  const room = p.jersey ? 700 : 1130
  fitText(ctx, p.firstName, 72, 420, room, 800, 96, true)
  fitText(ctx, p.lastName, 72, 520, room, 800, 96, true)
  fitText(ctx, [POSITIONS[p.position].label, p.height, p.gradYear && `Class of ${p.gradYear}`].filter(Boolean).join(', '), 72, 600, room, 500, 36)
}

function drawEnd(ctx: Ctx, p: Profile, logo?: ImageBitmap) {
  const ink = inkOn(p.clubColor)
  ctx.fillStyle = p.clubColor
  ctx.fillRect(0, 0, W, H)
  if (logo) drawLogo(ctx, logo, 72, 72, 120)
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  fitText(ctx, fullName(p), 72, 340, 1130, 800, 84, true)
  fitText(ctx, [POSITIONS[p.position].label, p.gradYear && `Class of ${p.gradYear}`].filter(Boolean).join(', '), 72, 400, 1130, 500, 36)
  if (p.contact) fitText(ctx, p.contact, 72, 500, 1130, 700, 48)
  fitText(ctx, p.club, 72, 556, 1130, 500, 32)
  ctx.globalAlpha = 0.7
  ctx.font = font(500, 22)
  ctx.fillText('Made with RosterReel', 72, H - 56)
  ctx.globalAlpha = 1
}

function drawBar(ctx: Ctx, p: Profile, clip: Clip, logo?: ImageBitmap) {
  const name = `${p.jersey ? `#${p.jersey} ` : ''}${fullName(p)}`
  const skill = SKILLS[clip.skill].label
  ctx.font = font(700, 26)
  const nameW = ctx.measureText(name).width
  ctx.font = font(500, 26)
  const skillW = ctx.measureText(skill).width
  const left = logo ? 76 : 24
  ctx.fillStyle = p.clubColor
  ctx.fillRect(0, H - 60, left + nameW + 24, 60)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(left + nameW + 24, H - 60, skillW + 40, 60)
  if (logo) drawLogo(ctx, logo, 18, H - 52, 44)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = inkOn(p.clubColor)
  ctx.font = font(700, 26)
  ctx.fillText(name, left, H - 29)
  ctx.fillStyle = '#0d2321'
  ctx.font = font(500, 26)
  ctx.fillText(skill, left + nameW + 44, H - 29)
  ctx.textBaseline = 'alphabetic'
}

/** Dims the frame except for a circle around the athlete. `t` runs 0 to 1. */
function drawSpot(ctx: Ctx, x: number, y: number, t: number) {
  const ease = 1 - (1 - Math.min(1, t * 2.5)) ** 3
  const r = 240 - 145 * ease
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, H)
  ctx.arc(x, y, r, 0, Math.PI * 2, true)
  ctx.fillStyle = `rgba(6, 28, 26, ${0.55 * ease})`
  ctx.fill('evenodd')
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = 6
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()
  ctx.restore()
}

/** Where a 0–1 point in the source frame lands once letterboxed into the reel. */
export function mapSpot(spot: { x: number; y: number }, vw: number, vh: number) {
  const s = Math.min(W / vw, H / vh)
  return { x: (W - vw * s) / 2 + spot.x * vw * s, y: (H - vh * s) / 2 + spot.y * vh * s }
}

export interface RenderJob {
  profile: Profile
  clips: Clip[]
  sources: Source[]
  logo?: ImageBitmap
  signal: AbortSignal
  onProgress: (fraction: number) => void
}

export async function renderReel({ profile, clips, sources, logo, signal, onProgress }: RenderJob): Promise<Blob> {
  await Promise.all([document.fonts.load(font(800, 80, true)), document.fonts.load(font(500, 30))])

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })!

  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const video = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY, keyFrameInterval: 2 })
  output.addVideoTrack(video, { frameRate: FPS })
  await output.start()

  const totalFrames = Math.ceil(reelSeconds(clips) * FPS)
  let frame = 0
  const push = async () => {
    signal.throwIfAborted()
    await video.add(frame / FPS, 1 / FPS)
    frame++
    if (frame % 10 === 0) onProgress(Math.min(0.99, frame / totalFrames))
  }
  const hold = async (seconds: number, draw: (t: number) => void) => {
    const n = Math.round(seconds * FPS)
    for (let i = 0; i < n; i++) {
      draw(i / n)
      await push()
    }
  }

  const opened = new Map<string, { input: Input; track: InputVideoTrack; offset: number }>()
  const open = async (sourceId: string) => {
    const hit = opened.get(sourceId)
    if (hit) return hit
    const source = sources.find((s) => s.id === sourceId)
    if (!source) throw new Error('A clip’s video is missing. Add the file again in the Footage step.')
    const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(source.file) })
    const track = await input.getPrimaryVideoTrack()
    if (!track || !(await track.canDecode()))
      throw new Error(`This browser can’t read ${source.name}. Convert it to an H.264 MP4 and try again.`)
    const entry = { input, track, offset: await track.getFirstTimestamp() }
    opened.set(sourceId, entry)
    return entry
  }

  try {
    await hold(TITLE_S, () => drawTitle(ctx, profile, logo))

    for (const clip of clips) {
      const { track, offset } = await open(clip.sourceId)
      const sink = new CanvasSink(track, { width: W, height: H, fit: 'contain', poolSize: 2 })
      const count = Math.round(clipSeconds(clip) * FPS)
      const times = Array.from({ length: count }, (_, i) => offset + clip.start + i / FPS)
      const spot = clip.spot && mapSpot(clip.spot, await track.getDisplayWidth(), await track.getDisplayHeight())
      let first = true
      for await (const got of sink.canvasesAtTimestamps(times)) {
        if (got && first && spot) {
          await hold(FREEZE_S, (t) => {
            ctx.drawImage(got.canvas, 0, 0)
            drawSpot(ctx, spot.x, spot.y, t)
            drawBar(ctx, profile, clip, logo)
          })
        }
        if (got) {
          ctx.drawImage(got.canvas, 0, 0)
          first = false
        }
        drawBar(ctx, profile, clip, logo)
        await push()
      }
    }

    await hold(END_S, () => drawEnd(ctx, profile, logo))
    await output.finalize()
    onProgress(1)
    return new Blob([target.buffer!], { type: 'video/mp4' })
  } catch (e) {
    if (output.state === 'started') await output.cancel()
    throw e
  } finally {
    for (const { input } of opened.values()) input.dispose()
  }
}
