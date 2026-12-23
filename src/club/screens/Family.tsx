import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Jersey, Problem, usePage } from '../../components/ui'
import { PUBLIC_FACTS } from '../../lib/consent'
import { POSITIONS } from '../../lib/rubric'
import { useStore } from '../context'
import { useAction, useLoad } from '../hooks'
import { PublicLink } from '../PublicLink'
import { ReelLink } from '../ReelLink'
import { Page } from '../Shell'
import { reelsToShow } from '../store'
import type { MyAthlete } from '../store'

export function FamilyHome() {
  const { store, paths } = useStore()
  const { data, error } = useLoad(() => store.myAthletes(), 'mine')
  usePage('Your athletes')
  return (
    <Page>
      <div className="max-w-2xl">
        <h1 className="text-3xl">Your athletes</h1>
        <Problem className="mt-4">{error}</Problem>
        {!data && !error && <p className="mt-4">Loading…</p>}
        {data?.length === 0 && <p className="mt-3">Nobody is connected to this account yet. Ask your club for an invite link, and open it while signed in here.</p>}
        {data && data.length > 0 && (
          <ul className="mt-5 border-b border-line">
            {data.map(({ athlete: a, club, consentedAt, reels }) => (
              <li key={a.id} className="border-t border-line">
                <Link to={`${paths.family}/${a.id}`} className="flex min-h-16 items-center gap-4 py-2">
                  <Jersey number={a.jersey} color={club.color} />
                  <span className="min-w-0">
                    <b className="block truncate">{a.firstName} {a.lastName}</b>
                    <span className="text-[15px]">{consentedAt && reelsToShow(reels).approved ? 'Page is live' : 'Page isn’t public'}, {club.name}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  )
}

export function FamilyAthlete() {
  const { store, paths } = useStore()
  const { athleteId = '' } = useParams()
  const { data, error, reload } = useLoad(async () => ({ mine: (await store.myAthletes()).find((m) => m.athlete.id === athleteId) }), athleteId)
  const mine = data?.mine
  usePage(mine && `${mine.athlete.firstName} ${mine.athlete.lastName}`)
  if (!data) return <Page>{error ? <Problem>{error}</Problem> : <p>Loading…</p>}</Page>
  if (!mine) {
    return (
      <Page>
        <h1 className="text-3xl">This account isn’t connected to that athlete</h1>
        <p className="mt-3">Ask your club for a new invite link, or sign in with the account you used before.</p>
        <Link className="btn-line mt-6" to={paths.family}>Your athletes</Link>
      </Page>
    )
  }
  const { athlete: a, club, consentedAt } = mine
  const { current, approved } = reelsToShow(mine.reels)
  const live = !!consentedAt && !!approved
  return (
    <Page>
      <div className="flex items-center gap-4">
        <Jersey number={a.jersey} color={club.color} size="size-20 text-3xl" />
        <div className="min-w-0">
          <h1 className="text-3xl wrap-anywhere">{a.firstName} {a.lastName}</h1>
          <p className="mt-1">{POSITIONS[a.position].label}, {club.name}</p>
        </div>
      </div>

      <ol className="mt-8 grid max-w-2xl gap-px border-2 border-line bg-line sm:grid-cols-3" aria-label="What a public page needs">
        <Stage done={!!approved || current?.status === 'in_review'} name="Reel sent" />
        <Stage done={!!approved} name="Club approved" />
        <Stage done={!!consentedAt} name="Guardian allowed" />
      </ol>
      <p className="mt-3 max-w-2xl" role="status">
        {live ? 'The page is live. Anyone with the link can see it.' : 'The page isn’t public. It needs all three of these.'}
      </p>
      {live && <PublicLink key={a.shareId} shareId={a.shareId} name={`${a.firstName} ${a.lastName}`} />}

      <div className="mt-10 grid gap-12 md:grid-cols-2">
        <section>
          <h2 className="text-2xl">Reel</h2>
          <ReelPart mine={mine} reload={reload} />
        </section>
        <section>
          <h2 className="text-2xl">Permission</h2>
          <Consent mine={mine} reload={reload} />
        </section>
      </div>
    </Page>
  )
}

function Stage({ done, name }: { done: boolean; name: string }) {
  return (
    <li className={`flex items-center justify-between gap-2 px-4 py-3 font-semibold sm:block ${done ? 'bg-zone text-white' : 'bg-white'}`}>
      <span className="block">{name}</span>
      <span className="text-[15px] font-medium">{done ? 'Done' : 'Not yet'}</span>
    </li>
  )
}

function ReelPart({ mine: { athlete, reels }, reload }: { mine: MyAthlete; reload: () => Promise<void> }) {
  const { current: reel, approved } = reelsToShow(reels)
  // A newer version can be waiting, or sent back, while the approved one is still up.
  const stillUp = approved && approved !== reel ? ' The reel approved before stays up until then.' : ''
  const [changing, setChanging] = useState(false)
  const sent = async () => {
    setChanging(false)
    await reload()
  }
  if (reel?.videoUrl && reel.status !== 'draft' && !changing) {
    return (
      <>
        <p className="mt-3">
          {reel.status === 'approved' ? `The club approved ${athlete.firstName}’s ${reel.season} reel.` : `The club has it and will check it before anything goes public.${stillUp}`}
        </p>
        <button className="btn-line mt-4" onClick={() => setChanging(true)}>{reel.status === 'approved' ? 'Send a newer reel' : 'Change the link'}</button>
      </>
    )
  }
  return (
    <>
      <p className="mb-5 mt-3">
        {reel?.status === 'approved' ? 'The approved reel stays up until the club approves the new one.'
          : reel?.videoUrl ? `The club sent this back. Ask your coach what to change, then send the new link.${stillUp}`
          : 'Your club gives you the finished video file. Put it on your own YouTube account, so your family stays in control of it.'}
      </p>
      <ReelLink athleteId={athlete.id} reel={reel} onSent={sent} />
      {changing && <button className="btn mt-2 px-0 text-zone underline" onClick={() => setChanging(false)}>Never mind</button>}
    </>
  )
}

function Consent({ mine: { athlete, club, relation, consentedAt }, reload }: { mine: MyAthlete; reload: () => Promise<void> }) {
  const { store } = useStore()
  const { busy, error, run } = useAction()
  const set = async (allow: boolean) => {
    if (await run(() => store.setConsent(athlete.id, allow))) await reload()
  }
  const shown = PUBLIC_FACTS.map((f) => ({ label: f.label, value: f.value(athlete, club.name) }))

  if (relation !== 'guardian') {
    return <p className="mt-3">{consentedAt ? 'Your parent or guardian has allowed your public page.' : 'Only a parent or guardian can allow your public page. Ask your club to send them their own invite link.'}</p>
  }
  return (
    <>
      {consentedAt ? (
        <>
          <p className="mt-3">You allowed {athlete.firstName}’s public page on {new Date(consentedAt).toLocaleDateString('en-US', { dateStyle: 'long' })}. Withdrawing takes the page down straight away.</p>
          <button className="btn-line mt-4 border-alert text-alert" disabled={busy} onClick={() => void set(false)}>Withdraw permission</button>
        </>
      ) : (
        <p className="mt-3">Nothing about {athlete.firstName} is public until you say so. College coaches need a link they can open without an account, so this is what they would see.</p>
      )}
      <Problem className="mt-4">{error}</Problem>

      <h3 className="mt-6 font-bold">{consentedAt ? 'What’s public when the page is live' : 'What becomes public'}</h3>
      <dl className="mt-2 border-b border-line bg-white">
        {shown.map((f) => (
          <div key={f.label} className="grid grid-cols-[7rem_1fr] gap-3 border-t border-line px-3 py-2">
            <dt className="text-[15px]">{f.label}</dt>
            <dd className="font-semibold wrap-anywhere">{f.value || <span className="font-normal text-ink/75">Not given, so not shown</span>}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[15px]">
        <li>Anyone with the link can open the page. We ask search engines not to list it.</li>
        <li>If your club corrects these details or approves a newer reel, the page changes too.</li>
        <li>The video is on YouTube. Withdrawing here hides our page, but only the owner of the YouTube account can remove the video.</li>
        <li>The contact email above is the only address on the page. The account you signed in with isn’t shown, and neither is any match footage.</li>
      </ul>
      {!consentedAt && (
        <button className="btn-go mt-5 py-3 text-left leading-snug" disabled={busy} onClick={() => void set(true)}>
          I’m {athlete.firstName}’s parent or guardian, and I allow this
        </button>
      )}
    </>
  )
}
