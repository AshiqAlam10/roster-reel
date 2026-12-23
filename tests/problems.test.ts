import { describe, expect, it } from 'vitest'
import { PlainError, explainExport } from '../src/lib/problems'
import { statSync } from 'node:fs'
import { SAMPLE_ID, cleanClips } from '../src/lib/project'

const seen = { wasHidden: false }
const named = (name: string, message = '') => Object.assign(new Error(message), { name })

describe('explainExport', () => {
  it('passes on messages that are already written for people', () => {
    expect(explainExport(new PlainError('Add the file again.'), { wasHidden: true })).toBe('Add the file again.')
  })
  it('recognises running out of memory however the browser words it', () => {
    for (const e of [new RangeError('Array buffer allocation failed'), named('QuotaExceededError'), new Error('Out of memory')])
      expect(explainExport(e, seen)).toMatch(/ran out of memory/)
  })
  it('recognises a file that was moved or changed', () => {
    expect(explainExport(named('NotReadableError'), seen)).toMatch(/moved, renamed or deleted/)
  })
  it('blames the hidden page only when the page was hidden', () => {
    const e = named('InvalidStateError', 'Codec reclaimed due to inactivity')
    expect(explainExport(e, { wasHidden: true })).toMatch(/left this page/)
    expect(explainExport(e, seen)).not.toMatch(/left this page/)
  })
  it('says which play it stopped on', () => {
    expect(explainExport(named('EncodingError'), { wasHidden: false, at: 'play 3 (Dig from 0:27)' })).toMatch(/play 3 \(Dig from 0:27\)/)
  })
  it('never shows raw browser wording, even for something that is not an Error', () => {
    for (const e of [undefined, 'boom', new TypeError("Cannot read properties of undefined (reading 'x')")])
      expect(explainExport(e, seen)).toMatch(/Try again/)
  })
})

describe('cleanClips', () => {
  const ok = { id: '1', sourceId: 'a.mp4:9', skill: 'dig', start: 1, end: 4, rating: 2 }
  it('keeps good clips and drops damaged ones', () => {
    const bad = [null, 7, {}, { ...ok, skill: 'spike' }, { ...ok, end: 0 }, { ...ok, start: '1' }, { ...ok, rating: 9 }]
    expect(cleanClips([ok, ...bad])).toEqual([ok])
    for (const junk of [undefined, null, 'x', {}]) expect(cleanClips(junk)).toEqual([])
  })
  it('drops a damaged circle but keeps the clip', () => {
    expect(cleanClips([{ ...ok, spot: { x: 'a' } }])).toEqual([ok])
    expect(cleanClips([{ ...ok, spot: { x: 0.5, y: 0.2 } }])[0].spot).toEqual({ x: 0.5, y: 0.2 })
  })
})

it('points the demo’s saved plays at the real sample file', () => {
  expect(SAMPLE_ID).toBe(`sample-match.mp4:${statSync('public/sample-match.mp4').size}`)
})
