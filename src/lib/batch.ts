export type JobState<T> =
  | { is: 'waiting' }
  | { is: 'working'; done: number }
  | { is: 'done'; result: T }
  | { is: 'failed'; why: string }
  | { is: 'cancelled' }

/** Makes things one at a time. One failing doesn't stop the rest; cancelling stops everything that isn't finished. */
export async function runBatch<T>(
  ids: string[],
  make: (id: string, onProgress: (done: number) => void) => Promise<T>,
  signal: AbortSignal,
  update: (id: string, state: JobState<T>) => void,
) {
  for (const id of ids) update(id, { is: 'waiting' })
  for (const id of ids) {
    if (signal.aborted) {
      update(id, { is: 'cancelled' })
      continue
    }
    update(id, { is: 'working', done: 0 })
    try {
      const result = await make(id, (done) => !signal.aborted && update(id, { is: 'working', done }))
      update(id, { is: 'done', result })
    } catch (e) {
      update(id, signal.aborted ? { is: 'cancelled' } : { is: 'failed', why: (e as Error).message })
    }
  }
}
