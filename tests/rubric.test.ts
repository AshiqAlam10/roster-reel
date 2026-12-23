import { describe, expect, it } from 'vitest'
import { clipFromTap, clipSeconds, coverage, orderClips } from '../src/lib/rubric'
import type { Clip, SkillId } from '../src/lib/rubric'

let n = 0
const clip = (skill: SkillId, rating: 1 | 2 | 3, seconds = 5): Clip => ({
  id: String(++n), sourceId: 'a', skill, rating, start: n * 10, end: n * 10 + seconds,
})

describe('orderClips', () => {
  it('puts the same clips in a different order for different positions', () => {
    const clips = [clip('attack', 2), clip('receive', 2), clip('block', 2)]
    expect(orderClips(clips, 'L').order[0].skill).toBe('receive')
    expect(orderClips(clips, 'MB').order.at(-1)!.skill).toBe('receive')
  })
  it('does not open with the same skill twice when there is another', () => {
    const { order } = orderClips([clip('attack', 3), clip('attack', 3), clip('serve', 1)], 'OH')
    expect(order.map((c) => c.skill)).toEqual(['attack', 'serve', 'attack'])
  })
  it('leaves out the weakest clips when the reel is too long', () => {
    const weak = clip('dig', 1, 60)
    const { order, left, seconds } = orderClips([weak, clip('attack', 3, 60), clip('attack', 2, 60), clip('receive', 3, 60)], 'OH')
    expect(left).toEqual([weak])
    expect(order).toHaveLength(3)
    expect(seconds).toBe(180)
  })
})

it('keeps a tapped clip inside the video', () => {
  expect(clipFromTap('attack', 1, 100, 'a').start).toBe(0)
  const late = clipFromTap('serve', 99.5, 100, 'a')
  expect(late.end).toBe(100)
  expect(clipSeconds(late)).toBeGreaterThan(0)
})

it('counts coverage per skill', () => {
  expect(coverage([clip('set', 1), clip('set', 3)], 'S')[0]).toEqual({ skill: 'set', have: 2, want: 8 })
})
