import type { ReactNode } from 'react'
import { Link, Outlet, useLocation, useParams } from 'react-router'
import { Problem, usePage } from '../components/ui'
import type { ClubOutlet } from './context'
import { useStore } from './context'
import { useLoad } from './hooks'

function DemoStrip() {
  return (
    <p className="bg-ink py-2 text-[15px] text-white">
      <span className="mx-auto block max-w-5xl px-4"><b>Demo club.</b> Everyone here is invented.<span className="hidden sm:inline"> Try anything: it all resets when you reload.</span></span>
    </p>
  )
}

/** `right` sits across from the logo. Without it there's a way to sign out. */
export function Top({ right, children }: { right?: ReactNode; children?: ReactNode }) {
  const { store } = useStore()
  return (
    <header className="bg-zone text-white">
      {store.demo && <DemoStrip />}
      <div className="mx-auto max-w-5xl px-4 pt-3">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex min-h-12 items-center text-lg font-extrabold">RosterReel</Link>
          {right ?? (!store.demo && <button className="btn px-0 font-semibold underline" onClick={() => void store.signOut()}>Sign out</button>)}
        </div>
        {children}
      </div>
    </header>
  )
}

/** A page with no tabs: signing in, choosing a club, or a message. Works before there is a store. */
export function Plain({ title, children }: { title?: string; children: ReactNode }) {
  usePage(title)
  return (
    <>
      <header className="bg-zone text-white">
        <div className="mx-auto max-w-5xl px-4 py-1.5">
          <Link to="/" className="inline-flex min-h-12 items-center text-lg font-extrabold">RosterReel</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8">
        <div className="max-w-xl">
          {title && <h1 className="text-3xl">{title}</h1>}
          {children}
        </div>
      </main>
    </>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <Top />
      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-8">{children}</main>
    </>
  )
}

/** Finds the club in the address and shows its tabs. `bare` leaves the header to the page itself. */
export function ClubShell({ bare }: { bare?: boolean }) {
  const { store, paths } = useStore()
  const { clubId = '' } = useParams()
  const { pathname } = useLocation()
  const { data: clubs, error, reload } = useLoad(() => store.clubs(), 'clubs')
  const club = clubs?.find((c) => c.id === clubId)

  if (!club) {
    return (
      <Page>
        {error && <Problem>{error}</Problem>}
        {!clubs && !error && <p>Loading…</p>}
        {clubs && (
          <>
            <h1 className="text-3xl">You’re not on this club’s staff</h1>
            <p className="mt-3">Ask a director for a staff invite, or check you’re signed in with the right Google account.</p>
            <Link className="btn-line mt-6" to={paths.clubs}>Your clubs</Link>
          </>
        )}
      </Page>
    )
  }

  const outlet = <Outlet context={{ club, reloadClub: reload } satisfies ClubOutlet} />
  if (bare) return outlet
  const base = paths.club(club.id)
  const tabs = [['Teams', base], ['Club', `${base}/settings`]]
  // Team and athlete pages belong to the first tab.
  const here = tabs.findLast(([, to]) => pathname.startsWith(to))
  return (
    <>
      <Top
        right={
          <Link to={paths.clubs} className="flex min-h-12 min-w-0 items-center gap-2 font-semibold">
            {club.logoUrl && <img src={club.logoUrl} alt="" className="size-8 object-contain" />}
            <span className="truncate">{club.name}</span>
          </Link>
        }
      >
        <nav aria-label="Club" className="-mx-2">
          <ul className="flex">
            {tabs.map(([name, to]) => (
              <li key={name} className="flex-1 sm:flex-none">
                <Link
                  to={to}
                  aria-current={here?.[1] === to ? (pathname === to ? 'page' : 'true') : undefined}
                  className="flex min-h-12 items-center justify-center border-b-4 border-transparent px-2 font-semibold aria-[current]:border-ball sm:px-4"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Top>
      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-6">
        {outlet}
      </main>
    </>
  )
}
