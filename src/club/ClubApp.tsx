import { Fragment, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { Problem, usePage } from '../components/ui'
import { StoreContext, useStore } from './context'
import { createDemoStore } from './demoStore'
import { useAction, useLoad } from './hooks'
import { keepInvite } from './invite'
import type { ClubStore } from './store'
import { AddAthletes } from './screens/AddAthletes'
import { AthleteScreen } from './screens/AthleteScreen'
import { ClubSettings } from './screens/ClubSettings'
import { Clubs, NewClub } from './screens/Clubs'
import { FamilyAthlete, FamilyHome } from './screens/Family'
import { Join } from './screens/Join'
import { PublicPage, Unavailable, PageDidntLoad } from './screens/PublicPage'
import { Review } from './screens/Review'
import { Staff } from './screens/Staff'
import { TagMatch } from './screens/TagMatch'
import { TeamScreen } from './screens/TeamScreen'
import { Teams } from './screens/Teams'
import { ClubShell, Plain } from './Shell'

let demoStore: ClubStore | undefined

export default function ClubApp() {
  const { pathname } = useLocation()
  const demo = /^\/club\/demo(\/|$)/.test(pathname)
  const [, front, token] = pathname.match(/^((?:\/club\/demo)?\/join)\/([^/]+)/) ?? []
  if (token) {
    keepInvite(token)
    return <Navigate to={front} replace />
  }
  return demo ? <Demo /> : <Real />
}

function Demo() {
  const [store] = useState(() => (demoStore ??= createDemoStore()))
  return (
    <StoreContext value={store}>
      <Routes>
        <Route path="demo/family" element={<FamilyHome />} />
        <Route path="demo/family/:athleteId" element={<FamilyAthlete />} />
        <Route path="demo/join" element={<Join />} />
        <Route path="demo/a/:shareId" element={<PublicPage />} />
        <Route path="demo/*" element={<ClubRoutes />} />
      </Routes>
    </StoreContext>
  )
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
let realStore: Promise<ClubStore> | undefined

function Real() {
  const { pathname } = useLocation()
  const [store, setStore] = useState<ClubStore>()
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!url || !key) return
    realStore ??= import('./supabaseStore').then((m) => m.createSupabaseStore(m.connect(url, key)))
    realStore.then(setStore, () => {
      realStore = undefined
      setError(true)
    })
  }, [])
  const area = pathname.split('/')[1]
  if (!url || !key) return area === 'a' ? <Unavailable /> : <NotSetUp />
  if (error && area === 'a') return <PageDidntLoad />
  if (error) return <Plain title="Club workspace"><Problem className="mt-4">The club workspace didn’t load. Check your connection, then reload the page.</Problem></Plain>
  if (!store) return <Plain><p>Loading…</p></Plain>
  // The one page here that never asks anyone to sign in.
  if (area === 'a') return <StoreContext value={store}><Routes><Route path=":shareId" element={<PublicPage />} /><Route path="*" element={<Unavailable />} /></Routes></StoreContext>
  return (
    <StoreContext value={store}>
      <SignedIn area={area}>
        {area === 'join' ? <Join />
          : area === 'family' ? <Routes><Route index element={<FamilyHome />} /><Route path=":athleteId" element={<FamilyAthlete />} /></Routes>
          : <ClubRoutes />}
      </SignedIn>
    </StoreContext>
  )
}

function NotSetUp() {
  return (
    <Plain title="The club workspace isn’t set up yet">
      <p className="mt-3">
        Clubs need a database, and this copy of RosterReel isn’t connected to one. You can look around the demo club instead, or make a
        reel for one athlete without an account.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="btn-go" to="/club/demo">Open the demo club</Link>
        <Link className="btn-line" to="/make">Make a reel</Link>
      </div>
    </Plain>
  )
}

const WELCOME: Record<string, [title: string, text: string]> = {
  join: ['You’ve been invited', 'Sign in with Google to accept. If Google won’t open here, go back to the message, and open the link in Safari or Chrome instead.'],
  family: ['Sign in to see your athlete', 'Use the Google account you accepted your club’s invite with.'],
  club: ['Sign in to your club', 'For directors and coaches. If a club sent you an invite link, open that link instead.'],
}

function SignedIn({ area, children }: { area: string; children: ReactNode }) {
  const { store } = useStore()
  const { data, error, reload } = useLoad(async () => ({ email: await store.who() }), 'who')
  useEffect(() => store.onSignInChange(() => void reload()), [store, reload])
  const { busy, error: failed, run } = useAction()
  const [title, text] = WELCOME[area] ?? WELCOME.club
  if (!data) return <Plain>{error ? <Problem>{error}</Problem> : <p>Loading…</p>}</Plain>
  // A different account must never see the last one's screens, so everything starts again when it changes.
  if (data.email) return <Fragment key={data.email}>{children}</Fragment>
  return (
    <Plain title={title}>
      <p className="mt-3">{text}</p>
      <button className="btn-go mt-6" disabled={busy} onClick={() => void run(() => store.signIn())}>Sign in with Google</button>
      <Problem className="mt-4">{failed}</Problem>
      <p className="mt-6">See <Link className="font-semibold text-zone underline" to="/privacy">what we store about you</Link> first if you like.</p>
      {area === 'club' && <p className="mt-6">
        Just want to look? <Link className="font-semibold text-zone underline" to="/club/demo">Open the demo club</Link>. It needs no account.
      </p>}
    </Plain>
  )
}

function ClubRoutes() {
  return (
    <Routes>
      <Route>
        <Route index element={<Clubs />} />
        <Route path="new" element={<NewClub />} />
        <Route path=":clubId/team/:teamId/tag" element={<ClubShell bare />}>
          <Route index element={<TagMatch />} />
        </Route>
        <Route path=":clubId" element={<ClubShell />}>
          <Route index element={<Teams />} />
          <Route path="team/:teamId" element={<TeamScreen />} />
          <Route path="team/:teamId/add" element={<AddAthletes />} />
          <Route path="athlete/:athleteId" element={<AthleteScreen />} />
          <Route path="review" element={<Review />} />
          <Route path="staff" element={<Staff />} />
          <Route path="settings" element={<ClubSettings />} />
          <Route path="*" element={<Missing />} />
        </Route>
      </Route>
    </Routes>
  )
}

export function Missing() {
  usePage('Not found')
  return (
    <>
      <h1 className="text-3xl">That isn’t here</h1>
      <p className="mt-3">It may have been removed, or the link is wrong. Use the tabs above to find your way back.</p>
    </>
  )
}
