import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import type { Source } from '../lib/project'
import { POSITIONS, SKILLS, clipFromTap, clipSeconds, skillsFor } from '../lib/rubric'
import type { Clip, PositionId, SkillId } from '../lib/rubric'
import { clock } from '../lib/time'
import { Jersey } from './ui'

const RATINGS = [[1, 'OK'], [2, 'Good'], [3, 'Best']] as const

export interface Player {
  id: string
  jersey: string
  firstName: string
  lastName: string
}

interface Props {
  /** The athlete's position, when tagging for one athlete. */
  position?: PositionId
  /** Everyone on the team, when tagging a whole team: tap a number, then a skill. */
  roster?: { players: Player[]; color: string }
  sources: Source[]
  clips: Clip[]
  onClips: (update: (old: Clip[]) => Clip[]) => void
  /** Shown under the buttons. */
  children?: ReactNode
}

export const playerName = (p: Player) => `${p.jersey ? `#${p.jersey} ` : ''}${p.firstName}`

export function TagStep({ position, roster, sources, clips, onClips, children }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const pendingSeek = useRef<number>(undefined)
  const stopAt = useRef<number>(undefined)
  const [sourceId, setSourceId] = useState(sources[0].id)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [fast, setFast] = useState(false)
  const [openId, setOpenId] = useState<string>()
  const [circling, setCircling] = useState<string>()
  const [lastAdded, setLastAdded] = useState<Clip>()
  /** The player tapped, and the moment it happened. The skill comes a second later. */
  const [armed, setArmed] = useState<{ player: Player; at: number }>()
  const [show, setShow] = useState('')

  const source = sources.find((s) => s.id === sourceId) ?? sources[0]
  const mine = clips
    .filter((c) => sources.some((s) => s.id === c.sourceId) && (!show || c.athleteId === show))
    .sort((a, b) => a.sourceId.localeCompare(b.sourceId) || a.start - b.start)

  useEffect(() => {
    if (video.current) video.current.playbackRate = fast ? 2 : 1
  }, [fast, source.id])

  function seek(id: string, t: number) {
    if (id === source.id && video.current) video.current.currentTime = t
    else {
      pendingSeek.current = t
      setSourceId(id)
    }
  }
  const patch = (id: string, change: Partial<Clip>) => onClips((old) => old.map((c) => (c.id === id ? { ...c, ...change } : c)))

  function nudge(clip: Clip, edge: 'start' | 'end', by: number) {
    const max = sources.find((s) => s.id === clip.sourceId)!.duration
    const start = edge === 'start' ? Math.min(clip.end - 1, Math.max(0, clip.start + by)) : clip.start
    const end = edge === 'end' ? Math.max(clip.start + 1, Math.min(max, clip.end + by)) : clip.end
    // The circle marks where the athlete stands at the first frame, so a new start needs a new circle.
    patch(clip.id, { start, end, ...(edge === 'start' && { spot: undefined }) })
    seek(clip.sourceId, edge === 'start' ? start : Math.max(start, end - 1))
  }

  const owner = (c: Clip) => roster?.players.find((p) => p.id === c.athleteId)
  const nameOf = (c: Clip) => (owner(c) ? `${playerName(owner(c)!)}, ${SKILLS[c.skill].label.toLowerCase()}` : SKILLS[c.skill].label)
  const skills = position ? skillsFor(position) : (Object.keys(SKILLS) as SkillId[])

  function add(skill: SkillId) {
    const at = armed?.at ?? video.current!.currentTime
    const clip = { ...clipFromTap(skill, at, source.duration, source.id), ...(armed && { athleteId: armed.player.id }) }
    onClips((old) => [...old, clip])
    setLastAdded(clip)
    setArmed(undefined)
  }

  function startCircle(clip: Clip) {
    video.current?.pause()
    stopAt.current = undefined
    seek(clip.sourceId, clip.start)
    setCircling(clip.id)
    video.current?.scrollIntoView({ block: 'center' })
  }

  function placeCircle(e: MouseEvent) {
    const v = video.current!
    const box = v.getBoundingClientRect()
    const scale = Math.min(box.width / v.videoWidth, box.height / v.videoHeight)
    const x = (e.clientX - box.left - (box.width - v.videoWidth * scale) / 2) / (v.videoWidth * scale)
    const y = (e.clientY - box.top - (box.height - v.videoHeight * scale) / 2) / (v.videoHeight * scale)
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    patch(circling!, { spot: { x, y } })
    setCircling(undefined)
  }

  return (
    <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <h1 className="sr-only">Mark your plays</h1>
        {sources.length > 1 && (
          <select aria-label="Video" className="field mb-3" value={source.id} onChange={(e) => setSourceId(e.target.value)}>
            {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <div className="relative -mx-4 bg-ink sm:mx-0">
          <video
            key={source.id}
            ref={video}
            src={source.url}
            playsInline
            muted
            preload="auto"
            className={`w-full object-contain ${source.portrait ? 'h-[45dvh]' : 'aspect-video'}`}
            onLoadedMetadata={(e) => {
              e.currentTarget.currentTime = pendingSeek.current ?? 0
              e.currentTarget.playbackRate = fast ? 2 : 1
              pendingSeek.current = undefined
            }}
            onTimeUpdate={(e) => {
              setTime(e.currentTarget.currentTime)
              if (stopAt.current !== undefined && e.currentTarget.currentTime >= stopAt.current) {
                e.currentTarget.pause()
                stopAt.current = undefined
              }
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
          {circling && (
            <button className="absolute inset-0 cursor-crosshair border-4 border-ball" onClick={placeCircle}>
              <span className="absolute inset-x-0 top-0 bg-ball px-3 py-2 text-left font-bold">Tap the athlete in the video</span>
            </button>
          )}
        </div>

        <div className="my-1 flex items-center gap-3">
          <input
            type="range" aria-label="Position in video" min={0} max={source.duration} step={0.1} value={time}
            aria-valuetext={clock(time)}
            className="h-12 min-w-0 flex-1 accent-zone"
            onChange={(e) => {
              stopAt.current = undefined
              seek(source.id, Number(e.target.value))
            }}
          />
          <span className="tabular-nums">{clock(time)}</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-key" onClick={() => seek(source.id, Math.max(0, time - 10))} aria-label="Back 10 seconds">−10</button>
          <button
            className="btn-key flex-1"
            onClick={() => {
              stopAt.current = undefined
              if (playing) video.current!.pause()
              else void video.current!.play()
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <button className="btn-key" onClick={() => seek(source.id, Math.min(source.duration, time + 10))} aria-label="Forward 10 seconds">+10</button>
          <button className="btn-key" aria-pressed={fast} onClick={() => setFast(!fast)}>{fast ? '2×' : '1×'}</button>
        </div>

        {/* With a roster, numbers and skills take turns in the same spot, so both stay in view under the video. */}
        <div className="mb-2 mt-4 flex items-end justify-between gap-3">
          <p className="font-semibold" aria-live="polite">
            {!roster ? 'Tap when the play happens' : armed ? `What did ${playerName(armed.player)} do?` : 'Tap the number as the play happens'}
          </p>
          {armed && <button className="-my-3 btn shrink-0 px-2 text-zone underline" onClick={() => setArmed(undefined)}>Wrong player</button>}
        </div>
        {roster && !armed ? (
          <div className="flex min-h-32 flex-wrap content-start gap-2">
            {roster.players.map((p) => (
              <button
                key={p.id}
                aria-label={`${p.jersey || 'No number'}, ${p.firstName} ${p.lastName}`}
                className="rounded-full active:outline-4 active:outline-offset-2 active:outline-ink"
                onClick={() => setArmed({ player: p, at: video.current!.currentTime })}
              >
                <Jersey number={p.jersey || `${p.firstName[0]}${p.lastName[0]}`} color={roster.color} size="size-13 text-xl" />
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {skills.map((s) => (
              <button
                key={s}
                className={`min-h-15 px-2 font-bold leading-tight ${armed ? 'bg-ball text-ink' : 'bg-zone text-white active:bg-zone-deep'}`}
                onClick={() => add(s)}
              >
                {SKILLS[s].label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2 flex min-h-12 items-center justify-between" aria-live="polite">
          {lastAdded && clips.some((c) => c.id === lastAdded.id) ? (
            <>
              <span className="min-w-0">{nameOf(lastAdded)} added, starting at {clock(lastAdded.start)}</span>
              <button className="btn px-2 text-zone underline" onClick={() => onClips((old) => old.filter((c) => c.id !== lastAdded.id))}>Undo</button>
            </>
          ) : (
            <span className="text-[15px] text-ink/75">
              {position ? POSITIONS[position].tip : 'The play is marked at the moment you tapped the number, so take your time with the skill.'}
            </span>
          )}
        </div>
        {children}
      </div>

      <section aria-label="Marked plays">
        <h2 className="text-xl">Marked plays</h2>
        {roster && (
          <select aria-label="Show plays for" className="field mt-3" value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="">Everyone</option>
            {roster.players.map((p) => <option key={p.id} value={p.id}>{playerName(p)} {p.lastName}</option>)}
          </select>
        )}
        {!mine.length && (
          <p className="mt-2">
            {roster
              ? 'Play the match. Each time you see a good play, tap the player’s number, then what they did. You can trim it afterwards.'
              : 'Play the match and tap a skill each time you see a good one. You can trim it afterwards.'}
          </p>
        )}
        <ul className="mt-2">
          {mine.map((c) => (
            <li key={c.id} className="border-t border-line py-2">
              <div className="flex items-center gap-2">
                <button
                  className="min-h-12 flex-1 text-left"
                  aria-expanded={openId === c.id}
                  onClick={() => setOpenId(openId === c.id ? undefined : c.id)}
                >
                  <b>{nameOf(c)}</b>{' '}
                  <span className="tabular-nums">{clock(c.start)}, {clipSeconds(c).toFixed(1)}s</span>
                  <span className="block text-[15px] text-ink/75">
                    {RATINGS[c.rating - 1][1]}{c.spot ? ', circled' : ''}
                  </span>
                </button>
                <button
                  className="btn-key"
                  onClick={() => {
                    seek(c.sourceId, c.start)
                    if (c.sourceId === source.id) {
                      stopAt.current = c.end
                      void video.current!.play()
                    }
                    video.current?.scrollIntoView({ block: 'center' })
                  }}
                >
                  Watch
                </button>
              </div>
              {openId === c.id && (
                <div className="mt-2 grid gap-3 bg-white p-3">
                  <div className="grid grid-cols-3 gap-2" role="group" aria-label="How good is this play?">
                    {RATINGS.map(([n, label]) => (
                      <button key={n} aria-pressed={c.rating === n} className="btn-key aria-pressed:border-zone aria-pressed:bg-zone aria-pressed:text-white" onClick={() => patch(c.id, { rating: n })}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {(['start', 'end'] as const).map((edge) => (
                    <div key={edge} className="flex items-center gap-2">
                      <span className="flex-1">{edge === 'start' ? 'Starts' : 'Ends'} at <span className="tabular-nums">{c[edge].toFixed(1)}s</span></span>
                      <button className="btn-key" aria-label={`${edge} half a second earlier`} onClick={() => nudge(c, edge, -0.5)}>−0.5</button>
                      <button className="btn-key" aria-label={`${edge} half a second later`} onClick={() => nudge(c, edge, 0.5)}>+0.5</button>
                    </div>
                  ))}
                  <div className="flex justify-between gap-2">
                    <button className="btn-line" onClick={() => startCircle(c)}>{c.spot ? 'Move the circle' : 'Circle the athlete'}</button>
                    <button className="btn text-alert" onClick={() => onClips((old) => old.filter((o) => o.id !== c.id))}>Remove</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
