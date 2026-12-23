import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Field, Jersey, Note, Problem, usePage } from '../../components/ui'
import { POSITIONS } from '../../lib/rubric'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import type { Athlete, Team } from '../store'
import { AthleteFields, trimmed } from './AthleteFields'

export function AthleteScreen() {
  const { store, club } = useClub()
  const { athleteId = '' } = useParams()
  const { data, error, reload } = useLoad(async () => {
    const [teams, athletes] = await Promise.all([store.teams(club.id), store.athletes(club.id)])
    return { teams, athlete: athletes.find((a) => a.id === athleteId) }
  }, athleteId)
  const a = data?.athlete
  usePage(a && `${a.firstName} ${a.lastName}`)

  if (!data) return error ? <Problem>{error}</Problem> : <p>Loading…</p>
  if (!a) return <h1 className="text-3xl">That athlete isn’t here any more</h1>
  const team = data.teams.find((t) => t.id === a.teamId)
  return (
    <>
      <div className="flex items-center gap-4">
        <Jersey number={a.jersey} color={club.color} size="size-20 text-3xl" />
        <div className="min-w-0">
          <h1 className="text-3xl wrap-anywhere">{a.firstName} {a.lastName}</h1>
          <p className="mt-1">{[POSITIONS[a.position].label, team?.name].filter(Boolean).join(', ')}</p>
        </div>
      </div>
      <Details key={a.id} athlete={a} teams={data.teams} onSaved={reload} />
    </>
  )
}

function Details({ athlete, teams, onSaved }: { athlete: Athlete; teams: Team[]; onSaved: () => Promise<void> }) {
  const { store, base } = useClub()
  const go = useNavigate()
  const [draft, setDraft] = useState(athlete)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const back = athlete.teamId ? `${base}/team/${athlete.teamId}` : base
  return (
    <form
      className="mt-8 max-w-2xl"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!(await run(() => store.updateAthlete(athlete.id, { ...trimmed(draft), teamId: draft.teamId })))) return
        setSaved(true)
        await onSaved()
      }}
    >
      <h2 className="mb-4 text-xl">Details</h2>
      <AthleteFields value={draft} onChange={(d) => { setDraft({ ...draft, ...d }); setSaved(false) }} />
      <div className="mt-5">
        <Field label="Team">
          <select className="field" value={draft.teamId ?? ''} onChange={(e) => { setDraft({ ...draft, teamId: e.target.value || undefined }); setSaved(false) }}>
            <option value="">Not on a team</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}, {t.season}</option>)}
          </select>
        </Field>
      </div>
      <Problem className="mt-4">{error}</Problem>
      {saved && <Note className="mt-4">Saved.</Note>}
      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <button className="btn-line" disabled={busy}>Save details</button>
        <button
          type="button" className="btn px-2 text-alert" disabled={busy}
          onClick={async () => {
            if (!confirm(`Delete ${athlete.firstName} ${athlete.lastName}? This removes their details, marked plays, reels and consent for good.`)) return
            if (await run(() => store.removeAthlete(athlete.id))) go(back, { replace: true })
          }}
        >
          Delete athlete
        </button>
      </div>
    </form>
  )
}
