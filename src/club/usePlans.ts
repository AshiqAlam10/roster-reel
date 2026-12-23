import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cleanClips } from '../lib/project'
import type { Clip } from '../lib/rubric'
import { MAX_PLAYS } from './store'
import type { Athlete, ClubStore, Reel } from './store'

const WAIT_MS = 1200

export type SaveState = { is: 'saved' } | { is: 'saving' } | { is: 'failed'; why: string }

/** Everyone's marked plays in one list, saved to each athlete's reel shortly after every change. */
export function usePlans(store: ClubStore, athletes: Athlete[], reels: Reel[], season: string) {
  const [clips, setClips] = useState<Clip[]>(() =>
    athletes.flatMap((a) => (reels.find((r) => r.athleteId === a.id)?.clips ?? []).map((c) => ({ ...c, athleteId: a.id }))),
  )
  const clipsOf = useCallback((id: string) => clips.filter((c) => c.athleteId === id), [clips])
  const planOf = useCallback((id: string) => JSON.stringify(cleanClips(clipsOf(id))), [clipsOf])

  const [state, setState] = useState<SaveState>({ is: 'saved' })
  const saved = useRef<Map<string, string>>(undefined)
  saved.current ??= new Map(athletes.map((a) => [a.id, planOf(a.id)]))
  const queue = useRef(Promise.resolve())
  const latest = useRef(planOf)
  latest.current = planOf

  const flush = useMemo(() => () => {
    // One save after another, so an older plan can never land on top of a newer one.
    queue.current = queue.current.then(async () => {
      try {
        for (const a of athletes) {
          const plan = latest.current(a.id)
          if (plan === saved.current!.get(a.id)) continue
          setState({ is: 'saving' })
          const list = JSON.parse(plan) as Clip[]
          if (list.length > MAX_PLAYS) throw new Error(`${a.firstName} has more than ${MAX_PLAYS} plays marked. Remove some of the weaker ones to save the rest.`)
          await store.savePlan(a.id, season, list)
          saved.current!.set(a.id, plan)
        }
        setState({ is: 'saved' })
      } catch (e) {
        setState({ is: 'failed', why: (e as Error).message })
      }
    })
    return queue.current
  }, [store, athletes, season])

  const dirty = useCallback(() => athletes.some((a) => latest.current(a.id) !== saved.current!.get(a.id)), [athletes])

  useEffect(() => {
    if (!dirty()) return
    setState((s) => (s.is === 'failed' ? s : { is: 'saving' }))
    const timer = setTimeout(() => void flush(), WAIT_MS)
    return () => clearTimeout(timer)
  }, [clips, dirty, flush])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => dirty() && e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      if (dirty()) void flush()
    }
  }, [dirty, flush])

  return { clips, setClips, clipsOf, state, flush }
}
