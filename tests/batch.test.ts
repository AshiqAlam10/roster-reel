import { expect, it } from 'vitest'
import { runBatch } from '../src/lib/batch'
import type { JobState } from '../src/lib/batch'

const log = () => {
  const seen: string[] = []
  return { seen, update: (id: string, s: JobState<string>) => void seen.push(`${id} ${s.is}`) }
}

it('makes one at a time, in order', async () => {
  const { seen, update } = log()
  let running = 0
  await runBatch(['a', 'b'], async (id) => {
    expect(++running).toBe(1)
    await new Promise((r) => setTimeout(r, 5))
    running--
    return id
  }, new AbortController().signal, update)
  expect(seen).toEqual(['a waiting', 'b waiting', 'a working', 'a done', 'b working', 'b done'])
})

it('carries on when one fails, and keeps why', async () => {
  const states = new Map<string, JobState<string>>()
  await runBatch(['a', 'b', 'c'], async (id) => {
    if (id === 'b') throw new Error('damaged')
    return id
  }, new AbortController().signal, (id, s) => void states.set(id, s))
  expect(states.get('b')).toEqual({ is: 'failed', why: 'damaged' })
  expect(states.get('c')).toEqual({ is: 'done', result: 'c' })
})

it('stops everything when cancelled, and keeps what was finished', async () => {
  const { seen, update } = log()
  const ctl = new AbortController()
  await runBatch(['a', 'b', 'c'], async (id) => {
    if (id === 'b') {
      ctl.abort()
      ctl.signal.throwIfAborted()
    }
    return id
  }, ctl.signal, update)
  expect(seen.slice(3)).toEqual(['a working', 'a done', 'b working', 'b cancelled', 'c cancelled'])
})
