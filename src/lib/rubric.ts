// The position rubric. This is the product's core opinion, so it lives in one file.
// These are STARTER weights. Get a college or club coach to correct them before
// describing them anywhere as coach-validated.

export type SkillId = 'attack' | 'set' | 'receive' | 'dig' | 'block' | 'serve'
export type PositionId = 'S' | 'OH' | 'MB' | 'OPP' | 'L'

export interface Skill {
  label: string
  /** Seconds kept before and after the moment you tap. */
  lead: number
  tail: number
}

export const SKILLS: Record<SkillId, Skill> = {
  attack: { label: 'Attack', lead: 4, tail: 1.5 },
  set: { label: 'Set', lead: 3, tail: 2.5 },
  receive: { label: 'Serve receive', lead: 3, tail: 2 },
  dig: { label: 'Dig', lead: 3, tail: 2 },
  block: { label: 'Block', lead: 3.5, tail: 1.5 },
  serve: { label: 'Serve', lead: 2.5, tail: 3 },
}

export interface Position {
  label: string
  /** How much each skill matters (1–5) and how many clips to aim for. */
  skills: Partial<Record<SkillId, { weight: number; want: number }>>
  tip: string
}

export const POSITIONS: Record<PositionId, Position> = {
  S: {
    label: 'Setter',
    skills: {
      set: { weight: 5, want: 8 },
      dig: { weight: 3, want: 3 },
      serve: { weight: 3, want: 3 },
      block: { weight: 2, want: 2 },
      attack: { weight: 1, want: 1 },
    },
    tip: 'Show sets to every hitter, including ones off a bad pass. Keep your feet and the hitter in frame.',
  },
  OH: {
    label: 'Outside hitter',
    skills: {
      attack: { weight: 5, want: 7 },
      receive: { weight: 4, want: 4 },
      dig: { weight: 3, want: 3 },
      block: { weight: 2, want: 2 },
      serve: { weight: 2, want: 2 },
    },
    tip: 'Mix your shots: line, cross-court, tip, out of system. Passing clips show you can play all six rotations.',
  },
  MB: {
    label: 'Middle blocker',
    skills: {
      block: { weight: 5, want: 6 },
      attack: { weight: 5, want: 6 },
      serve: { weight: 2, want: 2 },
      dig: { weight: 1, want: 1 },
    },
    tip: 'Start clips early enough to show you closing the block and getting off the net to hit.',
  },
  OPP: {
    label: 'Right side',
    skills: {
      attack: { weight: 5, want: 7 },
      block: { weight: 4, want: 4 },
      serve: { weight: 3, want: 3 },
      dig: { weight: 2, want: 2 },
      set: { weight: 1, want: 1 },
    },
    tip: 'Blocking the other team’s outside hitter matters nearly as much as your kills.',
  },
  L: {
    label: 'Libero',
    skills: {
      receive: { weight: 5, want: 7 },
      dig: { weight: 5, want: 7 },
      serve: { weight: 3, want: 3 },
      set: { weight: 2, want: 2 },
    },
    tip: 'Let each clip run long enough to show where the pass lands. That is what gets judged.',
  },
}

export interface Clip {
  id: string
  sourceId: string
  skill: SkillId
  start: number
  end: number
  rating: 1 | 2 | 3
  /** Where the athlete is at the start of the clip, as 0–1 of the video frame. */
  spot?: { x: number; y: number }
  /** Whose play it is, when tagging a whole team. Not saved in anyone's plan. */
  athleteId?: string
}

export const MAX_REEL_SECONDS = 180
const OPENING_CLIPS = 4

export const clipSeconds = (c: Clip) => c.end - c.start

export function skillsFor(position: PositionId): SkillId[] {
  const s = POSITIONS[position].skills
  return (Object.keys(s) as SkillId[]).sort((a, b) => s[b]!.weight - s[a]!.weight)
}

export function scoreClip(clip: Clip, position: PositionId): number {
  return (POSITIONS[position].skills[clip.skill]?.weight ?? 0) * clip.rating
}

/**
 * Strongest clips first (avoiding the same skill twice in a row where possible),
 * then the rest grouped by skill, most important skill first.
 * Clips that don't fit in the time limit are returned in `left`.
 */
export function orderClips(clips: Clip[], position: PositionId, maxSeconds = MAX_REEL_SECONDS) {
  const ranked = [...clips].sort(
    (a, b) => scoreClip(b, position) - scoreClip(a, position) || b.rating - a.rating || a.start - b.start,
  )
  const kept: Clip[] = []
  const left: Clip[] = []
  let total = 0
  for (const c of ranked) {
    if (total + clipSeconds(c) <= maxSeconds) {
      kept.push(c)
      total += clipSeconds(c)
    } else left.push(c)
  }

  const pool = [...kept]
  const opening: Clip[] = []
  while (opening.length < OPENING_CLIPS && pool.length) {
    const prev = opening.at(-1)?.skill
    const i = pool.findIndex((c) => c.skill !== prev)
    opening.push(...pool.splice(i === -1 ? 0 : i, 1))
  }
  const priority = skillsFor(position)
  const rank = (s: SkillId) => (priority.includes(s) ? priority.indexOf(s) : priority.length)
  pool.sort((a, b) => rank(a.skill) - rank(b.skill) || b.rating - a.rating)
  return { order: [...opening, ...pool], left, seconds: total }
}

export interface Coverage {
  skill: SkillId
  have: number
  want: number
}

export function coverage(clips: Clip[], position: PositionId): Coverage[] {
  return skillsFor(position).map((skill) => ({
    skill,
    have: clips.filter((c) => c.skill === skill).length,
    want: POSITIONS[position].skills[skill]!.want,
  }))
}

/** Turns a tap on the timeline into a clip, kept inside the video. */
export function clipFromTap(skill: SkillId, at: number, duration: number, sourceId: string): Clip {
  const { lead, tail } = SKILLS[skill]
  return {
    id: crypto.randomUUID(),
    sourceId,
    skill,
    start: Math.max(0, at - lead),
    end: Math.min(duration, at + tail),
    rating: 2,
  }
}
