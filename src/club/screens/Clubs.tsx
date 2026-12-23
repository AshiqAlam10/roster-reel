import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Field, Problem, usePage } from '../../components/ui'
import { useStore } from '../context'
import { useAction, useLoad } from '../hooks'
import { Page } from '../Shell'

/** Most people have one club, so this only shows when there are none, or several. */
export function Clubs() {
  const { store, paths } = useStore()
  const { data: clubs, error } = useLoad(() => store.clubs(), 'clubs')
  usePage('Your clubs')
  if (clubs?.length === 1) return <Navigate to={paths.club(clubs[0].id)} replace />
  if (clubs?.length === 0) return <NewClub />
  return (
    <Page>
      <Problem>{error}</Problem>
      {!clubs && !error && <p>Loading…</p>}
      {clubs && (
        <div className="max-w-xl">
          <h1 className="text-3xl">Your clubs</h1>
          <ul className="mt-5 border-b border-line">
            {clubs.map((c) => (
              <li key={c.id} className="border-t border-line">
                <Link to={paths.club(c.id)} className="flex min-h-16 items-center gap-4 font-bold">
                  <span aria-hidden className="size-6 border border-line" style={{ background: c.color }} />
                  <span className="min-w-0 truncate">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="btn-line mt-6" to={`${paths.clubs}/new`}>Add another club</Link>
        </div>
      )}
    </Page>
  )
}

export function NewClub() {
  const { store, paths } = useStore()
  const go = useNavigate()
  const [name, setName] = useState('')
  const { busy, error, run } = useAction()
  usePage('Create your club')
  return (
    <Page>
      <form
        className="max-w-xl"
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => { go(paths.club(await store.createClub(name.trim())), { replace: true }) })
        }}
      >
        <h1 className="text-3xl">Create your club</h1>
        <p className="mt-3">You’ll be its director. Add your logo, teams and athletes next. If a club already uses RosterReel, ask its director for a staff invite instead.</p>
        <div className="mt-6">
          <Field label="Club name"><input className="field" required minLength={2} maxLength={80} pattern=".*\S.*\S.*" title="At least two letters" autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        </div>
        <Problem className="mt-4">{error}</Problem>
        <button className="btn-go mt-6" disabled={busy}>Create club</button>
        <p className="mt-8">Here for your own athlete? <Link className="font-semibold text-zone underline" to={paths.family}>Go to your athletes</Link></p>
      </form>
    </Page>
  )
}
