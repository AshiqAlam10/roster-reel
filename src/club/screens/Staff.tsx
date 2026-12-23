import { Problem, usePage } from '../../components/ui'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import { InviteMaker, inviteName } from '../InviteMaker'
import type { Invite } from '../store'

export const until = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

export function Staff() {
  const { store, club } = useClub()
  const { data, error, reload } = useLoad(async () => {
    const [me, staff, invites] = await Promise.all([store.who(), store.staff(club.id), store.invites(club.id)])
    return { me, staff, invites: invites.filter((i) => !i.athleteId) }
  }, club.id)
  const { busy, error: failed, run } = useAction()
  usePage('Staff')
  if (club.role !== 'director') {
    return (
      <>
        <h1 className="text-3xl">Staff</h1>
        <p className="mt-3">Only directors can see and invite staff.</p>
      </>
    )
  }
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl">Staff</h1>
      <p className="mt-3">Coaches manage rosters, reels and family invites. Directors can also change the club and invite staff.</p>
      <InviteMaker kinds={['coach', 'director']} make={(role) => store.inviteStaff(club.id, role)} message={`${club.name} invited you to join its staff on RosterReel.`} onMade={() => void reload()} />
      <Problem className="mt-4">{error ?? failed}</Problem>
      {data && (
        <ul className="mt-8 border-b border-line">
          {data.staff.map((s) => (
            <li key={s.userId} className="flex min-h-16 items-center justify-between gap-3 border-t border-line py-2">
              <span className="min-w-0">
                <b className="block wrap-anywhere">{s.email}</b>
                <span className="text-[15px]">{inviteName(s.role)}{s.email === data.me && ', you'}</span>
              </span>
              {s.email !== data.me && (
                <button className="btn px-2 text-alert" disabled={busy} onClick={async () => {
                  if (confirm(`Remove ${s.email} from the staff? They lose access straight away.`) && (await run(() => store.removeStaff(club.id, s.userId)))) await reload()
                }}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && data.invites.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl">Waiting to be accepted</h2>
          <InviteList invites={data.invites} onChanged={reload} />
        </section>
      )}
    </div>
  )
}

export function InviteList({ invites, onChanged }: { invites: Invite[]; onChanged: () => Promise<void> }) {
  const { store } = useClub()
  const { busy, error, run } = useAction()
  return (
    <>
      <Problem className="mt-3">{error}</Problem>
      <ul className="mt-3 border-b border-line">
        {invites.map((i) => (
          <li key={i.id} className="flex min-h-16 items-center justify-between gap-3 border-t border-line py-2">
            <span>{inviteName(i.as)} link, works until {until(i.expiresAt)}</span>
            <button className="btn px-2 text-alert" disabled={busy} onClick={async () => { if (await run(() => store.cancelInvite(i.id))) await onChanged() }}>Cancel</button>
          </li>
        ))}
      </ul>
    </>
  )
}
