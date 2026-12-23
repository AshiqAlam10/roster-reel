import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FootageStep } from '../../components/FootageStep'
import { TagStep } from '../../components/TagStep'
import { BottomBar, Problem, Problems, usePage } from '../../components/ui'
import { loadSample } from '../../lib/project'
import { useSources } from '../../lib/useSources'
import { useClub } from '../context'
import { CoverageTable } from '../CoverageTable'
import { useAction, useLoad } from '../hooks'
import { MakeAll } from '../MakeAll'
import { Page, Top } from '../Shell'
import type { Athlete, Reel, Team } from '../store'
import { usePlans } from '../usePlans'
import { NoTeam, useTeam } from './TeamScreen'

const STEPS = ['Footage', 'Plays', 'Reels'] as const

/** Roster mode: one pass through a match, tagging everyone. */
export function TagMatch() {
  const { store, club, base } = useClub()
  const team = useTeam()
  const reels = useLoad(() => store.reels(club.id), club.id)
  usePage(team.data?.team && `Tag a match for ${team.data.team.name}`)
  const error = team.error ?? reels.error
  if (!team.data || !reels.data) return <Page>{error ? <Problem>{error}</Problem> : <p>Loading…</p>}</Page>
  if (!team.data.team) return <Page><NoTeam base={base} /></Page>
  return <Tagger team={team.data.team} athletes={team.data.athletes} reels={reels.data} />
}

function Tagger({ team, athletes, reels }: { team: Team; athletes: Athlete[]; reels: Reel[] }) {
  const { store, club, base } = useClub()
  const { sources, setSources, errors, checking, addFiles, removeSource } = useSources()
  const { clips, setClips, clipsOf, state, flush } = usePlans(store, athletes, reels, team.season)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const sample = useAction()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  const mayLeave = () => !busy || confirm('Stop making reels? The ones already saved are safe.')
  const usable = clips.filter((c) => sources.some((s) => s.id === c.sourceId)).length

  return (
    <>
      <Top
        right={
          <Link to={`${base}/team/${team.id}`} onClick={(e) => mayLeave() || e.preventDefault()} className="flex min-h-12 min-w-0 items-center font-semibold underline">
            <span className="truncate">{team.name}</span>
          </Link>
        }
      >
        <nav aria-label="Steps" className="-mx-2">
          <ol className="flex">
            {STEPS.map((name, i) => (
              <li key={name} className="flex-1 sm:flex-none">
                <button
                  onClick={() => i !== step && mayLeave() && setStep(i)}
                  disabled={i === 1 && !sources.length}
                  aria-current={i === step ? 'step' : undefined}
                  className="min-h-12 w-full border-b-4 border-transparent px-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50 aria-[current]:border-ball sm:px-4"
                >
                  {name}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </Top>

      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-6">
        <Problems list={errors} />
        {state.is === 'failed' && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-alert bg-white p-3 text-alert">
            <p>Your plays aren’t saved. {state.why}</p>
            <button className="btn-line" onClick={() => void flush()}>Save now</button>
          </div>
        )}
        {step === 0 && (
          <FootageStep sources={sources} clips={clips} checking={checking} onAdd={addFiles} onRemove={removeSource} keepsPlays>
            {store.demo && !sources.length && (
              <div className="mt-5">
                <button
                  className="btn-go" disabled={sample.busy}
                  onClick={async () => { if (await sample.run(async () => { const s = await loadSample(); setSources([s.source]) })) setStep(1) }}
                >
                  {sample.busy ? 'Opening the sample…' : 'Use the animated sample match'}
                </button>
                <Problem className="mt-4">{sample.error}</Problem>
              </div>
            )}
          </FootageStep>
        )}
        {step === 1 && sources.length > 0 && (
          <TagStep roster={{ players: athletes, color: club.color }} sources={sources} clips={clips} onClips={setClips}>
            <div className="mt-3 flex items-center justify-between gap-4 border-t border-line pt-3">
              <p className="text-[15px]" aria-live="polite">
                {usable} {usable === 1 ? 'play' : 'plays'}, {state.is === 'saved' ? 'saved' : state.is === 'saving' ? 'saving…' : 'not saved'}
              </p>
              <button className="btn-line shrink-0" onClick={() => setStep(2)}>See who’s covered</button>
            </div>
          </TagStep>
        )}
        {step === 2 && (
          <>
            <h1 className="text-3xl">Who has enough plays</h1>
            <CoverageTable athletes={athletes} clipsOf={clipsOf} />
            <MakeAll club={club} athletes={athletes} clipsOf={clipsOf} sources={sources} onBusy={setBusy} />
          </>
        )}
      </main>

      {step === 0 && (
        <BottomBar note={!sources.length && 'Add a video to start tagging.'}>
          <button className="btn-go shrink-0" disabled={!sources.length} onClick={() => setStep(1)}>Mark plays</button>
        </BottomBar>
      )}
    </>
  )
}
