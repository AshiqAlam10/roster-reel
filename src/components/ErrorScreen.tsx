import { Component } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { TopBar } from './ui'

// What browsers say when a file from the site can't be fetched: Chrome, Firefox, then Safari.
const NOT_LOADED = /dynamically imported module|importing a module script failed|unable to preload css/i

class Catch extends Component<{ path: string; children: ReactNode }, { error?: unknown }> {
  state: { error?: unknown } = {}
  static getDerivedStateFromError = (error: unknown) => ({ error })
  componentDidUpdate(before: { path: string }) {
    if (this.state.error && before.path !== this.props.path) this.setState({ error: undefined })
  }
  render() {
    if (!this.state.error) return this.props.children
    const notLoaded = NOT_LOADED.test(String(this.state.error))
    return (
      <>
        <TopBar />
        <main className="mx-auto max-w-5xl px-4 pb-16 pt-10">
          <div role="alert">
          <h1 className="text-3xl">{notLoaded ? 'Part of the app didn’t load' : 'Something went wrong'}</h1>
          <p className="mt-3 max-w-xl">
            {notLoaded ? 'Your connection may have dropped, or a newer version just came out. Reloading usually fixes it.' : 'That’s our fault, not yours. Reloading usually fixes it.'}
            {' '}Plays you’ve marked are saved, but you’ll need to add your videos again.
          </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn-go" onClick={() => location.reload()}>Reload the page</button>
            {/* A full load on purpose, in case the app itself is in a bad state. */}
            <a className="btn-line" href="/">Go to the home page</a>
          </div>
        </main>
      </>
    )
  }
}

/** Shows a way out instead of a blank page when a screen crashes. Going to another page clears it. */
export function CatchErrors({ children }: { children: ReactNode }) {
  return <Catch path={useLocation().pathname}>{children}</Catch>
}
