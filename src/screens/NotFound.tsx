import { Link } from 'react-router'
import { NoIndex, TopBar, usePage } from '../components/ui'

export function NotFound() {
  usePage('Page not found')
  return (
    <>
      <NoIndex />
      <TopBar />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
        <h1 className="text-3xl">There’s no page here</h1>
        <p className="mt-3 max-w-xl">The address may have a typo, or the page may have moved. If someone sent you this link, ask them to copy it again.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="btn-go" to="/">Go to the home page</Link>
          <Link className="btn-line" to="/make">Make a reel</Link>
        </div>
      </main>
    </>
  )
}
