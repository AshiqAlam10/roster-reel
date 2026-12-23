import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Field, Problem, usePage } from '../../components/ui'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import { byJersey } from '../store'
import type { Team } from '../store'
import { AthleteList } from './AthleteList'

/** The team in the address, with its athletes in jersey order. */
export function useTeam() {
  const { store, club } = useClub()
  const { teamId = '' } = useParams()
  return useLoad(async () => {
    const [teams, athletes] = await Promise.all([store.teams(club.id), store.athletes(club.id)])
    return { team: teams.find((t) => t.id === teamId), athletes: athletes.filter((a) => a.teamId === teamId).sort(byJersey) }
  }, teamId)
}

export function TeamScreen() {
  const { club, base } = useClub()
  const { data, error, reload } = useTeam()
  const [editing, setEditing] = useState(false)
  usePage(data?.team?.name)

  if (!data) return error ? <Problem>{error}</Problem> : <p>Loading…</p>
  const { team, athletes } = data
  if (!team) return <NoTeam base={base} />
  return (
    <>
      <h1 className="text-3xl wrap-anywhere">{team.name}</h1>
      <p className="mt-1">{team.season}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {athletes.length > 0 && <Link className="btn-go" to={`${base}/team/${team.id}/tag`}>Tag a match</Link>}
        <Link className={athletes.length ? 'btn-line' : 'btn-go'} to={`${base}/team/${team.id}/add`}>Add athletes</Link>
        <button className="btn px-2 text-zone underline" aria-expanded={editing} onClick={() => setEditing(!editing)}>Edit team</button>
      </div>
      {editing && <EditTeam key={team.id} team={team} onSaved={() => { setEditing(false); void reload() }} />}
      {athletes.length ? (
        <section className="mt-8 max-w-2xl">
          <h2 className="text-xl">Roster</h2>
          <AthleteList athletes={athletes} color={club.color} base={base} />
        </section>
      ) : (
        <p className="mt-8">No athletes yet. Paste your roster from a spreadsheet, or add them one at a time.</p>
      )}
    </>
  )
}

export function NoTeam({ base }: { base: string }) {
  return (
    <>
      <h1 className="text-3xl">That team isn’t here</h1>
      <p className="mt-3">It may have been removed.</p>
      <Link className="btn-line mt-6" to={base}>All teams</Link>
    </>
  )
}

function EditTeam({ team, onSaved }: { team: Team; onSaved: () => void }) {
  const { store, base } = useClub()
  const go = useNavigate()
  const [name, setName] = useState(team.name)
  const [season, setSeason] = useState(team.season)
  const { busy, error, run } = useAction()
  return (
    <form
      className="mt-4 max-w-xl bg-white p-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (await run(() => store.updateTeam(team.id, { name: name.trim(), season: season.trim() }))) onSaved()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Team name"><input className="field" required maxLength={60} pattern=".*\S.*" title="Give the team a name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Season"><input className="field" required minLength={4} maxLength={12} value={season} onChange={(e) => setSeason(e.target.value)} /></Field>
      </div>
      <Problem className="mt-4">{error}</Problem>
      <div className="mt-4 flex flex-wrap justify-between gap-3">
        <button className="btn-line" disabled={busy}>Save team</button>
        <button
          type="button" className="btn px-2 text-alert" disabled={busy}
          onClick={async () => {
            if (!confirm(`Remove ${team.name}? Its athletes stay in the club without a team.`)) return
            if (await run(() => store.removeTeam(team.id))) go(base, { replace: true })
          }}
        >
          Remove team
        </button>
      </div>
    </form>
  )
}
