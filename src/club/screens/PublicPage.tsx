import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { usePage } from '../../components/ui'
import { inkOn } from '../../lib/color'
import { POSITIONS } from '../../lib/rubric'
import { useStore } from '../context'
import { useLoad } from '../hooks'
import { ReelPlayer } from '../ReelPlayer'

/** Search engines are asked to stay away from every address like this one, live or not. netlify.toml says it too. */
const NoIndex = () => <meta name="robots" content="noindex, nofollow" />

export function PublicPage() {
  const { store, paths } = useStore()
  const { shareId = '' } = useParams()
  const { data, error } = useLoad(async () => ({ profile: await store.publicProfile(shareId) }), shareId)
  const p = data?.profile
  usePage(p ? `${p.firstName} ${p.lastName}` : 'Athlete page')

  if (error) return <PageDidntLoad />
  if (!data) return <Message><p>Loading…</p></Message>
  if (!p) return <Unavailable demo={store.demo} />

  const name = `${p.firstName} ${p.lastName}`
  const facts = [
    ['Position', POSITIONS[p.position].label], ['Class of', p.gradYear], ['Height', p.height], ['Jersey', p.jersey && `#${p.jersey}`], ['Season', p.season],
  ].filter(([, v]) => v)
  const ink = inkOn(p.club.color)
  return (
    <>
      <NoIndex />
      <header style={{ background: p.club.color, color: ink }}>
        {/* The net and the attack line, as on the reel's opening card. */}
        <div className="mx-auto max-w-5xl px-4 pt-4">
          <div className="flex min-h-12 items-center gap-3">
            {p.club.logoUrl && <img src={p.club.logoUrl} alt="" className="size-12 object-contain" />}
            <p className="text-lg font-semibold wrap-anywhere">{p.club.name}</p>
          </div>
        </div>
        <div className="mt-4 h-1.5 opacity-25" style={{ background: ink }} aria-hidden />
        <div className="mt-7 h-1 opacity-25" style={{ background: ink }} aria-hidden />
        <div className="mx-auto flex max-w-5xl items-end justify-between gap-5 px-4 pb-8 pt-9">
          <h1 className="min-w-0 text-[2.4rem] wrap-anywhere sm:text-6xl">{p.firstName}<br />{p.lastName}</h1>
          {p.jersey && <p className="jersey shrink-0 text-7xl leading-none sm:text-9xl" aria-hidden>{p.jersey}</p>}
        </div>
      </header>
      <main className="mx-auto grid max-w-5xl gap-8 px-4 pb-16 pt-6 md:grid-cols-[1.8fr_1fr]">
        <div className="-mx-4 sm:mx-0"><ReelPlayer url={p.videoUrl} title={`${name}’s reel`} /></div>
        <div>
          <dl className="border-b border-line">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>
            ))}
          </dl>
          {p.contactEmail && (
            <>
              <a className="btn-line mt-6 w-full" href={`mailto:${encodeURIComponent(p.contactEmail).replace('%40', '@')}?subject=${encodeURIComponent(`${name}, ${POSITIONS[p.position].label.toLowerCase()}${p.gradYear && `, class of ${p.gradYear}`}`)}`}>
                Email about {p.firstName}
              </a>
              <p className="mt-2 text-[15px] wrap-anywhere">{p.contactEmail}</p>
            </>
          )}
        </div>
      </main>
      <footer className="mx-auto max-w-5xl px-4 pb-10 text-[15px] text-ink/80">
        <p>Shared by {p.club.name}, with permission from a parent or guardian.</p>
        {store.demo
          ? <p className="mt-2">This is a demo: {p.firstName} is invented. <Link className="font-semibold text-zone underline" to={paths.clubs}>Back to the demo club</Link></p>
          : <p className="mt-2">Made with <Link className="font-semibold text-zone underline" to="/">RosterReel</Link></p>}
      </footer>
    </>
  )
}

/** The same words whatever the reason, so the page never gives away whether an athlete exists or who said no. */
export function Unavailable({ demo }: { demo?: boolean }) {
  usePage('Athlete page')
  return (
    <Message title="This page isn’t available">
      <p className="mt-3">Check the link with whoever sent it to you.</p>
      {demo && <Link className="btn-line mt-6" to="/club/demo">Back to the demo club</Link>}
    </Message>
  )
}

export const PageDidntLoad = () => (
  <Message title="This page didn’t load"><p className="mt-3">Check your connection, then reload the page.</p></Message>
)

function Message({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <>
      <NoIndex />
      <header className="bg-zone px-4 py-1.5 text-white">
        <div className="mx-auto max-w-5xl"><Link to="/" className="inline-flex min-h-12 items-center text-lg font-extrabold">RosterReel</Link></div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
        {title && <h1 className="text-3xl">{title}</h1>}
        {children}
      </main>
    </>
  )
}
