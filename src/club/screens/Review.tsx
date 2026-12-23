import { useState } from 'react'
import { Link } from 'react-router'
import { Jersey, Note, Problem, usePage } from '../../components/ui'
import { POSITIONS } from '../../lib/rubric'
import { useClub } from '../context'
import { useAction, useLoad } from '../hooks'
import { ReelPlayer } from '../ReelPlayer'
import type { Athlete, Reel } from '../store'

export function Review() {
  const { store, club, reloadWaiting } = useClub()
  const [last, setLast] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const [athletes, reels, consented] = await Promise.all([store.athletes(club.id), store.reels(club.id), store.consented(club.id)])
    return reels.filter((r) => r.status === 'in_review').reverse().flatMap((reel) => {
      const athlete = athletes.find((a) => a.id === reel.athleteId)
      return athlete ? [{ reel, athlete, allowed: consented.includes(athlete.id) }] : []
    })
  }, club.id)
  usePage('Review reels')
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl">Review reels</h1>
      <p className="mt-3">Watch each reel through before you approve it. Check it shows the right athlete, and nothing the club or family wouldn’t want public.</p>
      <Problem className="mt-4">{error}</Problem>
      {last && <Note className="mt-5">{last}</Note>}
      {!data && !error && <p className="mt-5">Loading…</p>}
      {data?.length === 0 && <p className="mt-6 font-semibold">Nothing is waiting for review.</p>}
      <ul className="mt-6 grid gap-12">
        {data?.map((item) => <Item key={`${item.reel.id}${item.reel.videoUrl}`} {...item} onDone={async (what) => { setLast(what); await Promise.all([reload(), reloadWaiting()]) }} />)}
      </ul>
    </div>
  )
}

function Item({ reel, athlete: a, allowed, onDone }: { reel: Reel; athlete: Athlete; allowed: boolean; onDone: (what: string) => Promise<void> }) {
  const { store, club, base } = useClub()
  const { busy, error, run } = useAction()
  const [played, setPlayed] = useState(false)
  const name = `${a.firstName} ${a.lastName}`
  return (
    <li>
      <div className="mb-4 flex items-center gap-4">
        <Jersey number={a.jersey} color={club.color} />
        <div className="min-w-0">
          <h2 className="text-xl wrap-anywhere">{name}</h2>
          <p className="text-[15px]">{POSITIONS[a.position].label}, {reel.season}. {allowed ? 'A guardian allows the public page.' : 'No guardian has allowed the page yet.'}</p>
        </div>
      </div>
      <ReelPlayer url={reel.videoUrl!} title={`${name}’s reel`} onPlay={() => setPlayed(true)} />
      <Problem className="mt-4">{error}</Problem>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={played ? 'btn-go' : 'btn-line'} disabled={busy} onClick={async () => {
          if (await run(() => store.approveReel(reel.id, reel.videoUrl!)))
            await onDone(allowed ? `Approved. ${a.firstName}’s page is live.` : `Approved. ${a.firstName}’s page goes live when a guardian allows it.`)
        }}>
          Approve
        </button>
        <button className="btn-line" disabled={busy} onClick={async () => {
          if (await run(() => store.returnReel(reel.id))) await onDone(`Sent back. Tell ${a.firstName}’s family what to change.`)
        }}>
          Send back
        </button>
        <Link className="btn px-2 text-zone underline" to={`${base}/athlete/${a.id}`}>Athlete details</Link>
      </div>
    </li>
  )
}
