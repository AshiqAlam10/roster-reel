import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { load, loadSample, openSource, sampleProfile, save } from '../lib/project'
import type { Profile, Source } from '../lib/project'
import { POSITIONS } from '../lib/rubric'
import type { Clip, PositionId } from '../lib/rubric'
import { AthleteStep } from '../components/AthleteStep'
import { FootageStep } from '../components/FootageStep'
import { TagStep } from '../components/TagStep'

// The video library is only downloaded when someone reaches the last step.
const ExportStep = lazy(() => import('../components/ExportStep').then((m) => ({ default: m.ExportStep })))

const STEPS = ['Athlete', 'Footage', 'Plays', 'Reel'] as const

export function Maker() {
  const [params] = useSearchParams()
  const sample = params.get('sample') === '1'
  const [saved] = useState(load)
  const [profile, setProfile] = useState<Profile>(() => {
    const position = params.get('position') as PositionId | null
    if (sample) return sampleProfile
    return position && position in POSITIONS ? { ...saved.profile, position } : saved.profile
  })
  const [clips, setClips] = useState<Clip[]>(sample ? [] : saved.clips)
  const [sources, setSources] = useState<Source[]>([])
  const [logo, setLogo] = useState<ImageBitmap>()
  const [step, setStep] = useState(sample ? 2 : 0)
  const [errors, setErrors] = useState<string[]>([])
  const [checking, setChecking] = useState('')
  const [busy, setBusy] = useState(false)
  const sampleAsked = useRef(false)

  // The sample never overwrites someone's own saved work.
  useEffect(() => {
    if (!sample) save({ profile, clips })
  }, [sample, profile, clips])

  useEffect(() => {
    if (!sample || sampleAsked.current) return
    sampleAsked.current = true
    loadSample().then(
      (s) => {
        setSources([s.source])
        setClips(s.clips)
      },
      (e: Error) => setErrors([e.message]),
    )
  }, [sample])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  async function addFiles(files: File[]) {
    setErrors([])
    const fail = (why: string) => setErrors((old) => [...old, why])
    for (const f of files) {
      setChecking(f.name)
      try {
        const s = await openSource(f)
        // Playing a video and re-encoding it are different abilities. Better to find out now than after tagging a match.
        // If the check itself can't load, carry on: the last step checks again.
        const why = await import('../lib/render').then((m) => m.problemWith(f), () => undefined)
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

  const mayLeave = () => !busy || confirm('Stop making this reel? Your plays are saved.')

  // Saved tags only count once their video has been added again this session.
  const usable = clips.filter((c) => sources.some((s) => s.id === c.sourceId))
  const blocked = [
    !(profile.firstName.trim() && profile.lastName.trim()) && 'Add a first and last name to continue.',
    !sources.length && 'Add at least one video to continue.',
    !usable.length && 'Mark at least one play to continue.',
  ]
  const furthest = blocked.findIndex(Boolean) === -1 ? 3 : blocked.findIndex(Boolean)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-zone text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 px-4 pt-3">
          <Link to="/" onClick={(e) => mayLeave() || e.preventDefault()} className="inline-flex min-h-12 items-center text-lg font-extrabold">RosterReel</Link>
          <nav aria-label="Steps" className="w-full sm:w-auto">
            <ol className="flex">
              {STEPS.map((name, i) => (
                <li key={name} className="flex-1">
                  <button
                    onClick={() => i !== step && mayLeave() && setStep(i)}
                    disabled={i > furthest}
                    aria-current={i === step ? 'step' : undefined}
                    className="min-h-12 w-full border-b-4 border-transparent px-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50 aria-[current]:border-ball sm:px-4"
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-6">
        {errors.length > 0 && (
          <div role="alert" className="mb-5 grid gap-2 border-l-4 border-alert bg-white p-3 text-alert">
            {errors.map((e) => <p key={e} className="wrap-anywhere">{e}</p>)}
          </div>
        )}
        {step === 0 && <AthleteStep profile={profile} onChange={setProfile} logo={logo} onLogo={setLogo} />}
        {step === 1 && (
          <FootageStep
            sources={sources}
            clips={clips}
            checking={checking}
            onAdd={addFiles}
            onRemove={(id) => {
              setSources((old) => old.filter((s) => s.id !== id))
              setClips((old) => old.filter((c) => c.sourceId !== id))
            }}
          />
        )}
        {step === 2 &&
          (sources.length ? (
            <TagStep position={profile.position} sources={sources} clips={clips} onClips={setClips} />
          ) : (
            !errors.length && <p>Loading the sample match…</p>
          ))}
        {step === 3 && (
          <Suspense fallback={<p>Loading…</p>}>
            <ExportStep profile={profile} clips={usable} sources={sources} logo={logo} onBusy={setBusy} />
          </Suspense>
        )}
      </main>

      {step < 3 && (
        <div className="fixed inset-x-0 bottom-0 border-t-2 border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <p className="text-[15px] leading-snug" aria-live="polite">
              {blocked[step] || (step === 2 ? `${usable.length} ${usable.length === 1 ? 'play' : 'plays'} marked` : '')}
            </p>
            <button className="btn-go shrink-0" disabled={!!blocked[step]} onClick={() => setStep(step + 1)}>
              {['Add footage', 'Mark plays', 'Build reel'][step]}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
