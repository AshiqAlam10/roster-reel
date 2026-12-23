import { useState } from 'react'
import { openSource } from './project'
import type { Source } from './project'

/** The match videos open in this tab. They're read from this device and never sent anywhere. */
export function useSources() {
  const [sources, setSources] = useState<Source[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [checking, setChecking] = useState('')

  async function addFiles(files: File[]) {
    setErrors([])
    const fail = (why: string) => setErrors((old) => [...old, why])
    for (const f of files) {
      setChecking(f.name)
      try {
        const s = await openSource(f)
        // Playing a video and re-encoding it are different abilities. Better to find out now than after tagging a match.
        // If the check itself can't load, carry on: the last step checks again.
        const why = await import('./render').then((m) => m.problemWith(f), () => undefined)
        if (why) {
          URL.revokeObjectURL(s.url)
          fail(why)
        } else setSources((old) => (old.some((o) => o.id === s.id) ? old : [...old, s]))
      } catch (e) {
        fail((e as Error).message)
      }
    }
    setChecking('')
  }
  const removeSource = (id: string) => setSources((old) => old.filter((s) => s.id !== id))
  return { sources, setSources, errors, setErrors, checking, addFiles, removeSource }
}
