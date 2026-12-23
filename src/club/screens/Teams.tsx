import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Field, Problem, usePage } from '../../components/ui'
import { seasonOf } from '../../lib/roster'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import { byJersey } from '../store'
import { AthleteList } from './AthleteList'

export function Teams() {
  const { store, club, base } = useClub()
  usePage(club.name)
  const { data, error } = useLoad(async () => {
    const [teams, athletes] = await Promise.all([store.teams(club.id), store.athletes(club.id)])
    return { teams, athletes }
  }, club.id)
  const loose = data?.athletes.filter((a) => !a.teamId).sort(byJersey) ?? []

  return (
    <div className="grid gap-12 md:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="text-3xl">Teams</h1>
        <Problem className="mt-4">{error}</Problem>
        {!data && !error && <p className="mt-4">Loading…</p>}
        {data && !data.teams.length && <p className="mt-3">Add your first team, then paste in its roster.</p>}
        {data && data.teams.length > 0 && (
          <ul className="mt-5 border-b border-line">
            {data.teams.map((t) => {
              const n = data.athletes.filter((a) => a.teamId === t.id).length
              return (
                <li key={t.id} className="border-t border-line">
                  <Link to={`${base}/team/${t.id}`} className="flex min-h-16 items-center justify-between gap-4 py-2">
                    <span className="min-w-0">
                      <b className="block truncate text-xl">{t.name}</b>
                      <span className="text-[15px]">{t.season}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{n} {n === 1 ? 'athlete' : 'athletes'}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        {loose.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl">Not on a team</h2>
            <AthleteList athletes={loose} color={club.color} base={base} />
          </section>
        )}
      </div>
      {data && <AddTeam first={!data.teams.length} />}
    </div>
  )
}

function AddTeam({ first }: { first: boolean }) {
  const { store, club, base } = useClub()
  const go = useNavigate()
  const [name, setName] = useState('')
  const [season, setSeason] = useState(() => seasonOf(new Date()))
  const { busy, error, run } = useAction()
  return (
    <form
      className="self-start"
      onSubmit={(e) => {
        e.preventDefault()
        void run(async () => { go(`${base}/team/${await store.addTeam(club.id, name.trim(), season.trim())}/add`) })
      }}
    >
      <h2 className="text-xl">Add a team</h2>
      <div className="mt-4 grid gap-4">
        <Field label="Team name"><input className="field" required maxLength={60} pattern=".*\S.*" title="Give the team a name" placeholder="16 Blue" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Season"><input className="field" required minLength={4} maxLength={12} value={season} onChange={(e) => setSeason(e.target.value)} /></Field>
      </div>
      <Problem className="mt-4">{error}</Problem>
      <button className={`${first ? 'btn-go' : 'btn-line'} mt-4`} disabled={busy}>Add team</button>
    </form>
  )
}
