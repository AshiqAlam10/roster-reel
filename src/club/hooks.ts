import { useCallback, useEffect, useRef, useState } from 'react'

/** Loads something, and again whenever `key` changes or reload() is called. Old answers never replace newer ones. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key?: string; data?: T; error?: string }>({})
  const latest = useRef(load)
  latest.current = load
  const run = useRef(0)
  const reload = useCallback(async () => {
    const mine = ++run.current
    try {
      const data = await latest.current()
      if (mine === run.current) setState({ key, data })
    } catch (e) {
      if (mine === run.current) setState((old) => ({ key, data: old.key === key ? old.data : undefined, error: (e as Error).message }))
    }
  }, [key])
  useEffect(() => {
    void reload()
    return () => { run.current++ }
  }, [reload])
  return { data: state.key === key ? state.data : undefined, error: state.key === key ? state.error : undefined, reload }
}

/** Runs one action at a time and keeps its error message. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const running = useRef(false)
  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false
    running.current = true
    setBusy(true)
    setError(undefined)
    try {
      await action()
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [])
  return { busy, error, run }
}
