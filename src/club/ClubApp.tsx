import { Fragment, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { Problem, usePage } from '../components/ui'
import { StoreContext, useStore } from './context'
import { createDemoStore } from './demoStore'
import { useAction, useLoad } from './hooks'
import type { ClubStore } from './store'
import { AddAthletes } from './screens/AddAthletes'
import { AthleteScreen } from './screens/AthleteScreen'
import { ClubSettings } from './screens/ClubSettings'
import { Clubs, NewClub } from './screens/Clubs'
import { TagMatch } from './screens/TagMatch'
import { TeamScreen } from './screens/TeamScreen'
import { Teams } from './screens/Teams'
import { ClubShell, Plain } from './Shell'

let demoStore: ClubStore | undefined

export default function ClubApp() {
  const demo = /^\/club\/demo(\/|$)/.test(useLocation().pathname)
  return demo ? <Demo /> : <Real />
}

function Demo() {
  const [store] = useState(() => (demoStore ??= createDemoStore()))
  return <StoreContext value={store}><ClubRoutes under="demo" /></StoreContext>
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
let realStore: Promise<ClubStore> | undefined

function Real() {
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
  if (!url || !key) return <NotSetUp />
  if (error) return <Plain title="Club workspace"><Problem className="mt-4">The club workspace didn’t load. Check your connection, then reload the page.</Problem></Plain>
  if (!store) return <Plain><p>Loading…</p></Plain>
  return <StoreContext value={store}><SignedIn><ClubRoutes /></SignedIn></StoreContext>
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

function SignedIn({ children }: { children: ReactNode }) {
  const { store } = useStore()
  const { data, error, reload } = useLoad(async () => ({ email: await store.who() }), 'who')
  useEffect(() => store.onSignInChange(() => void reload()), [store, reload])
  const { busy, error: failed, run } = useAction()
  if (!data) return <Plain>{error ? <Problem>{error}</Problem> : <p>Loading…</p>}</Plain>
  // A different account must never see the last one's screens, so everything starts again when it changes.
  if (data.email) return <Fragment key={data.email}>{children}</Fragment>
  return (
    <Plain title="Sign in to your club">
      <p className="mt-3">For directors and coaches. If a club sent you an invite link, open that link instead.</p>
      <button className="btn-go mt-6" disabled={busy} onClick={() => void run(() => store.signIn())}>Sign in with Google</button>
      <Problem className="mt-4">{failed}</Problem>
      <p className="mt-6">
        Just want to look? <Link className="font-semibold text-zone underline" to="/club/demo">Open the demo club</Link>. It needs no account.
      </p>
    </Plain>
  )
}

function ClubRoutes({ under }: { under?: string }) {
  return (
    <Routes>
      <Route path={under}>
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
