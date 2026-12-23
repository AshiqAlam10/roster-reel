import { useEffect, useRef, useState } from 'react'
import { Jersey, Note, Problem } from '../components/ui'
import { stayAwake } from '../lib/awake'
import { runBatch } from '../lib/batch'
import type { JobState } from '../lib/batch'
import { explainExport } from '../lib/problems'
import { reelFileName } from '../lib/project'
import type { Profile, Source } from '../lib/project'
import { orderClips } from '../lib/rubric'
import type { Clip } from '../lib/rubric'
import type { Athlete, Club } from './store'

interface Made {
  file: File
  url: string
}

interface Props {
  club: Club
  athletes: Athlete[]
  clipsOf: (id: string) => Clip[]
  sources: Source[]
  onBusy: (busy: boolean) => void
}

const profileOf = (a: Athlete, club: Club): Profile => ({
  firstName: a.firstName, lastName: a.lastName, jersey: a.jersey, position: a.position, gradYear: a.gradYear, height: a.height,
  club: club.name, clubColor: club.color, contact: a.contactEmail,
})

function save({ file, url }: Made) {
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
}

async function loadLogo(url: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('No logo')
  return createImageBitmap(await res.blob())
}

/** Makes one reel after another on this device, and saves each as soon as it's done. */
export function MakeAll({ club, athletes, clipsOf, sources, onBusy }: Props) {
  const [jobs, setJobs] = useState<Map<string, JobState<Made>>>(new Map())
  const [noLogo, setNoLogo] = useState(false)
  const [error, setError] = useState('')
  const abort = useRef<AbortController>(undefined)
  const urls = useRef<string[]>([])

  const open = (c: Clip) => sources.some((s) => s.id === c.sourceId)
  const ready = athletes.filter((a) => clipsOf(a.id).some(open))
  const elsewhere = [...new Set(athletes.flatMap((a) => clipsOf(a.id)).filter((c) => !open(c)).map((c) => c.sourceId.slice(0, c.sourceId.lastIndexOf(':'))))]
  const none = athletes.filter((a) => !clipsOf(a.id).length)
  const states = [...jobs.values()]
  const busy = states.some((j) => j.is === 'working' || j.is === 'waiting')
  const left = ready.filter((a) => jobs.get(a.id)?.is !== 'done')

  useEffect(() => () => {
    abort.current?.abort()
    urls.current.forEach((u) => URL.revokeObjectURL(u))
  }, [])
  useEffect(() => {
    if (!busy) return
    onBusy(true)
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      onBusy(false)
      window.removeEventListener('beforeunload', warn)
    }
  }, [busy, onBusy])

  async function make(list: Athlete[]) {
    const ctl = (abort.current = new AbortController())
    const update = (id: string, state: JobState<Made>) => setJobs((old) => new Map(old).set(id, state))
    setError('')
    const awake = stayAwake()
    for (const a of list) update(a.id, { is: 'waiting' })
    try {
      const { renderReel } = await import('../lib/render')
      const logo = club.logoUrl ? await loadLogo(club.logoUrl).catch(() => undefined) : undefined
      setNoLogo(!!club.logoUrl && !logo)
      await runBatch<Made>(list.map((a) => a.id), async (id, onProgress) => {
        const athlete = athletes.find((a) => a.id === id)!
        const profile = profileOf(athlete, club)
        let at: string | undefined
        try {
          const blob = await renderReel({
            profile, logo, sources, signal: ctl.signal, onProgress, onPlay: (name) => { at = name },
            clips: orderClips(clipsOf(id).filter(open), athlete.position).order,
          })
          const file = new File([blob], reelFileName(profile, athlete.jersey && `${athlete.jersey}-`), { type: 'video/mp4' })
          const made = { file, url: URL.createObjectURL(file) }
          urls.current.push(made.url)
          save(made)
          return made
        } catch (e) {
          throw ctl.signal.aborted ? e : new Error(explainExport(e, { wasHidden: awake.wasHidden(), at }))
        }
      }, ctl.signal, update)
    } catch {
      setJobs(new Map())
      setError('The video tools didn’t load. Check your connection and try again.')
    } finally {
      awake.stop()
    }
  }

  const finished = states.filter((j) => j.is === 'done').length
  return (
    <section className="mt-12">
      <h2 className="text-2xl">Make the reels</h2>
      <p className="mt-2 max-w-2xl">
        This device makes them one at a time and saves each file. Your browser may ask to allow several downloads: say yes.
      </p>
      {elsewhere.length > 0 && (
        <p className="mt-4 max-w-2xl border-l-4 border-court bg-white p-3 wrap-anywhere">
          Some plays are from {elsewhere.join(', ')}. Open {elsewhere.length === 1 ? 'that file' : 'those files'} in the Footage step to include them.
        </p>
      )}
      <Problem className="mt-4">{error}</Problem>
      {noLogo && <Problem className="mt-4">Your club’s logo didn’t load, so these reels don’t have it. Check your connection and make them again.</Problem>}
      {!busy && states.length > 0 && !error && (
        <Note className="mt-4">
          {states.some((j) => j.is === 'cancelled') ? 'Cancelled. ' : ''}{finished} of {states.length} {states.length === 1 ? 'reel' : 'reels'} saved.
        </Note>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {busy ? (
          <button className="btn-line" onClick={() => abort.current?.abort()}>Cancel</button>
        ) : (
          left.length > 0 && (
            <button className="btn-go" onClick={() => void make(left)}>
              {states.length ? `Make the ${left.length} left` : left.length === 1 ? 'Make 1 reel' : `Make all ${left.length} reels`}
            </button>
          )
        )}
        {!busy && states.length > 0 && !left.length && <button className="btn-line" onClick={() => void make(ready)}>Make them all again</button>}
      </div>
      {!ready.length && !elsewhere.length && <p className="mt-2">Mark at least one play for someone first.</p>}

      <ul className="mt-6 max-w-2xl border-b border-line">
        {ready.map((a) => {
          const job = jobs.get(a.id)
          const { order, left: cut } = orderClips(clipsOf(a.id).filter(open), a.position)
          return (
            <li key={a.id} className="flex items-center gap-4 border-t border-line py-3">
              <Jersey number={a.jersey} color={club.color} />
              <div className="min-w-0 flex-1">
                <b className="block truncate">{a.firstName} {a.lastName}</b>
                {job?.is === 'working' ? (
                  <progress aria-label={`${a.firstName}’s reel`} className="mt-1.5 block h-3 w-full accent-zone" value={job.done} max={1} />
                ) : job?.is === 'failed' ? (
                  <span role="alert" className="block text-[15px] text-alert">{job.why}</span>
                ) : (
                  <span className="text-[15px]">
                    {job?.is === 'waiting' ? 'Waiting' : job?.is === 'done' ? `Saved, ${(job.result.file.size / 1e6).toFixed(1)} MB`
                      : `${order.length} ${order.length === 1 ? 'play' : 'plays'}${cut.length ? `, ${cut.length} left out to stay under 3 minutes` : ''}`}
                  </span>
                )}
              </div>
              {job?.is === 'done' && <button className="btn px-2 text-zone underline" onClick={() => save(job.result)}>Save again<span className="sr-only">, {a.firstName}’s reel</span></button>}
            </li>
          )
        })}
      </ul>
      {none.length > 0 && ready.length > 0 && <p className="mt-4 text-[15px]">No plays yet: {none.map((a) => a.firstName).join(', ')}.</p>}
    </section>
  )
}
