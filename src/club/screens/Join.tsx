import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Problem, usePage } from '../../components/ui'
import { useStore } from '../context'
import { useAction, useLoad } from '../hooks'
import { dropInvite, heldInvite } from '../invite'
import { Page } from '../Shell'

/** Where an invite link ends up, once its secret is out of the address and the person is signed in. */
export function Join() {
  const { store, paths } = useStore()
  const go = useNavigate()
  const [token] = useState(heldInvite)
  const who = useLoad(() => store.who(), 'who')
  const { busy, error, run } = useAction()
  usePage('Accept your invite')

  if (!token) {
    return (
      <Page>
        <h1 className="text-3xl">Open your invite link again</h1>
        <p className="mt-3 max-w-xl">Go back to the message with the link and tap it. If you’ve already accepted it, go straight to your page.</p>
        <Elsewhere />
      </Page>
    )
  }
  return (
    <Page>
      <h1 className="text-3xl">Accept your invite</h1>
      <p className="mt-3 max-w-xl">
        {store.demo ? 'In the real app you’d sign in with Google first. Here you can go straight in.' : <>You’re signed in as <b className="wrap-anywhere">{who.data}</b>. The invite will belong to this account.</>}
      </p>
      <Problem className="mt-5 max-w-xl">{error}</Problem>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          className="btn-go" disabled={busy}
          onClick={() => void run(async () => {
            const { clubId, athleteId } = await store.acceptInvite(token)
            dropInvite()
            go(athleteId ? `${paths.family}/${athleteId}` : paths.club(clubId), { replace: true })
          })}
        >
          Accept invite
        </button>
        {!store.demo && <button className="btn-line" onClick={() => void store.signOut()}>Use a different account</button>}
      </div>
      {error && <Elsewhere />}
    </Page>
  )
}

function Elsewhere() {
  const { paths } = useStore()
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Link className="btn-line" to={paths.family}>Your athletes</Link>
      <Link className="btn-line" to={paths.clubs}>Your clubs</Link>
    </div>
  )
}
