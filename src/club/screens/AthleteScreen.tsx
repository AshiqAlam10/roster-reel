import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Field, Jersey, Note, Problem, usePage } from '../../components/ui'
import { POSITIONS } from '../../lib/rubric'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import { InviteMaker, inviteName } from '../InviteMaker'
import { ReelLink } from '../ReelLink'
import type { Athlete, Reel, Team } from '../store'
import { AthleteFields, trimmed } from './AthleteFields'
import { InviteList } from './Staff'

export function AthleteScreen() {
  const { store, club } = useClub()
  const { athleteId = '' } = useParams()
  const { data, error, reload } = useLoad(async () => {
    const [teams, athletes, reels, consented] = await Promise.all([store.teams(club.id), store.athletes(club.id), store.reels(club.id), store.consented(club.id)])
    return {
      teams,
      athlete: athletes.find((a) => a.id === athleteId),
      reel: reels.find((r) => r.athleteId === athleteId),
      consented: consented.includes(athleteId),
    }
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
      <div className="mt-10 grid max-w-2xl gap-12">
        <ReelSection athlete={a} reel={data.reel} consented={data.consented} reload={reload} />
        <FamilySection athlete={a} />
        <Details key={a.id} athlete={a} teams={data.teams} onSaved={reload} />
      </div>
    </>
  )
}

function ReelSection({ athlete, reel, consented, reload }: { athlete: Athlete; reel?: Reel; consented: boolean; reload: () => Promise<void> }) {
  const [adding, setAdding] = useState(false)
  const plays = reel?.clips.length ?? 0
  const state =
    reel?.status === 'approved' ? 'Approved.'
    : reel?.status === 'in_review' ? 'Waiting for review.'
    : plays ? `${plays} ${plays === 1 ? 'play' : 'plays'} marked. No video sent yet.`
    : 'No plays marked and no video yet.'
  return (
    <section>
      <h2 className="text-2xl">Reel</h2>
      <p className="mt-3">{state} {consented ? 'A guardian has allowed the public page.' : 'No guardian has allowed the public page yet.'}</p>
      {adding ? (
        <div className="mt-5"><ReelLink athleteId={athlete.id} reel={reel} onSent={async () => { setAdding(false); await reload() }} /></div>
      ) : (
        <button className="btn-line mt-4" onClick={() => setAdding(true)}>{reel?.videoUrl ? 'Add a newer video link' : 'Add the video link yourself'}</button>
      )}
    </section>
  )
}

function FamilySection({ athlete }: { athlete: Athlete }) {
  const { store, club } = useClub()
  const { data, error, reload } = useLoad(async () => {
    const [people, invites] = await Promise.all([store.family(athlete.id), store.invites(club.id)])
    return { people, invites: invites.filter((i) => i.athleteId === athlete.id) }
  }, athlete.id)
  const { busy, error: failed, run } = useAction()
  return (
    <section>
      <h2 className="text-2xl">Family</h2>
      <p className="mt-3">A parent or guardian has to allow the public page. Staff can’t do it for them.</p>
      <Problem className="mt-4">{error ?? failed}</Problem>
      {data && data.people.length > 0 && (
        <ul className="mt-4 border-b border-line">
          {data.people.map((p) => (
            <li key={p.userId} className="flex min-h-16 items-center justify-between gap-3 border-t border-line py-2">
              <span className="min-w-0">
                <b className="block">{inviteName(p.relation)}</b>
                <span className="text-[15px] wrap-anywhere">{p.email ?? 'Joined with their own account'}</span>
              </span>
              <button className="btn px-2 text-alert" disabled={busy} onClick={async () => {
                const warning = p.relation === 'guardian' ? ` This also ends permission for ${athlete.firstName}’s public page.` : ''
                if (confirm(`Remove ${p.email ?? 'this account'}?${warning}`) && (await run(() => store.removeFamily(athlete.id, p.userId)))) await reload()
              }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <InviteMaker
        kinds={['guardian', 'athlete']}
        make={(relation) => store.inviteFamily(athlete.id, relation)}
        message={`${club.name} invited you to ${athlete.firstName}’s recruiting reel on RosterReel.`}
        onMade={() => void reload()}
      />
      {data && data.invites.length > 0 && <InviteList invites={data.invites} onChanged={reload} />}
    </section>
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
      onSubmit={async (e) => {
        e.preventDefault()
        if (!(await run(() => store.updateAthlete(athlete.id, { ...trimmed(draft), teamId: draft.teamId })))) return
        setSaved(true)
        await onSaved()
      }}
    >
      <h2 className="mb-4 text-2xl">Details</h2>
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
