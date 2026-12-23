import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BottomBar, Field, Jersey, Note, Problem, usePage } from '../../components/ui'
import { emptyAthlete, parseRoster } from '../../lib/roster'
import { POSITIONS } from '../../lib/rubric'
import { useClub } from '../context'
import { useAction } from '../hooks'
import { AthleteFields, trimmed } from './AthleteFields'
import { NoTeam, useTeam } from './TeamScreen'

export function AddAthletes() {
  const { base } = useClub()
  const { data, error, reload } = useTeam()
  const [how, setHow] = useState<'paste' | 'one'>('paste')
  usePage('Add athletes')
  if (!data) return error ? <Problem>{error}</Problem> : <p>Loading…</p>
  if (!data.team) return <NoTeam base={base} />
  const props = { teamId: data.team.id, taken: data.athletes.map((a) => a.jersey), reload }
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl wrap-anywhere">Add athletes to {data.team.name}</h1>
      <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="How to add them">
        {([['paste', 'Paste a list'], ['one', 'One at a time']] as const).map(([id, label]) => (
          <button key={id} aria-pressed={how === id} className="btn-key aria-pressed:border-zone aria-pressed:bg-zone aria-pressed:text-white" onClick={() => setHow(id)}>{label}</button>
        ))}
      </div>
      {how === 'paste' ? <PasteList {...props} /> : <OneAtATime {...props} />}
    </div>
  )
}

interface Props {
  teamId: string
  taken: string[]
  reload: () => Promise<void>
}

function PasteList({ teamId, taken, reload }: Props) {
  const { store, club, base } = useClub()
  const go = useNavigate()
  const [text, setText] = useState('')
  const { busy, error, run } = useAction()
  const rows = parseRoster(text, taken)
  const good = rows.filter((r) => r.athlete)
  const bad = rows.filter((r) => r.problem)
  const count = `${good.length} ${good.length === 1 ? 'athlete' : 'athletes'}`

  return (
    <>
      <div className="mt-5">
        <Field label="Roster" hint="One athlete per line: number, first, last, position, grad year. Copying cells from a spreadsheet works too.">
          <textarea
            className="field min-h-44 py-2 font-medium" spellCheck={false} autoComplete="off" value={text}
            placeholder={'7, Juno, Marlowick, OH, 2028\n11, Saffi, Lindenby, S, 2027'}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </div>
      <Problem className="mt-4">{error}</Problem>
      {rows.length > 0 && (
        <section className="mt-7">
          <h2 className="text-xl">Check before adding</h2>
          <ul className="mt-3 border-b border-line">
            {rows.map((r, i) => (
              <li key={i} className={`border-t border-line py-2.5 ${r.problem ? 'border-l-4 border-l-alert bg-white pl-3' : ''}`}>
                {r.athlete ? (
                  <div className="flex items-center gap-4">
                    <Jersey number={r.athlete.jersey} color={club.color} />
                    <span className="min-w-0">
                      <b className="block truncate">{r.athlete.firstName} {r.athlete.lastName}</b>
                      <span className="text-[15px]">{POSITIONS[r.athlete.position].label}{r.athlete.gradYear && `, class of ${r.athlete.gradYear}`}</span>
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="block font-semibold wrap-anywhere">{r.line}</span>
                    <span className="text-[15px] text-alert">{r.problem}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <BottomBar note={bad.length > 0 && `${bad.length} ${bad.length === 1 ? 'line needs' : 'lines need'} fixing`}>
        <button
          className="btn-go shrink-0" disabled={busy || !good.length}
          onClick={async () => {
            if (!(await run(() => store.addAthletes(club.id, teamId, good.map((r) => r.athlete!))))) return
            // Leave only what still needs fixing, so nobody has to paste the whole list again.
            if (bad.length) {
              setText(bad.map((r) => r.line).join('\n'))
              await reload()
            } else go(`${base}/team/${teamId}`)
          }}
        >
          {good.length ? `Add ${count}` : 'Add athletes'}
        </button>
      </BottomBar>
    </>
  )
}

function OneAtATime({ teamId, taken, reload }: Props) {
  const { store, club, base } = useClub()
  const go = useNavigate()
  const [athlete, setAthlete] = useState(emptyAthlete)
  const [added, setAdded] = useState('')
  const { busy, error, run } = useAction()
  const clash = athlete.jersey && taken.includes(athlete.jersey) ? `Number ${athlete.jersey} is already on this team.` : ''
  return (
    <form
      className="mt-6"
      onSubmit={async (e) => {
        e.preventDefault()
        const next = trimmed(athlete)
        if (!(await run(() => store.addAthletes(club.id, teamId, [next])))) return
        setAdded(`${next.firstName} ${next.lastName} added.`)
        setAthlete({ ...emptyAthlete, contactEmail: next.contactEmail })
        await reload()
      }}
    >
      {added && <Note className="mb-5">{added}</Note>}
      <AthleteFields value={athlete} onChange={(a) => { setAthlete(a); setAdded('') }} />
      <Problem className="mt-4">{clash || error}</Problem>
      <BottomBar>
        <button type="button" className="btn px-2 text-zone underline" onClick={() => go(`${base}/team/${teamId}`)}>Done</button>
        <button className="btn-go shrink-0" disabled={busy || !!clash}>Add athlete</button>
      </BottomBar>
    </form>
  )
}
