import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { inkOn } from '../lib/color'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[15px] text-ink/75">{hint}</span>}
    </label>
  )
}

/** Something went wrong, and how to fix it. */
export function Problem({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return children ? <p role="alert" className={`border-l-4 border-alert bg-white p-3 wrap-anywhere text-alert ${className}`}>{children}</p> : null
}

export function Problems({ list }: { list: string[] }) {
  return list.length ? (
    <div role="alert" className="mb-5 grid gap-2 border-l-4 border-alert bg-white p-3 text-alert">
      {list.map((e) => <p key={e} className="wrap-anywhere">{e}</p>)}
    </div>
  ) : null
}

export function Note({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p role="status" className={`border-l-4 border-zone bg-white p-3 ${className}`}>{children}</p>
}

/** A player's number. Circles are only used for players. */
export function Jersey({ number, color, size = 'size-12 text-lg' }: { number: string; color: string; size?: string }) {
  return (
    <span className={`jersey inline-flex shrink-0 items-center justify-center rounded-full tabular-nums ${size}`} style={{ background: color, color: inkOn(color) }}>
      <span aria-hidden={!number}>{number || '–'}</span>
    </span>
  )
}

/** Asks search engines not to list a page. netlify.toml says it too for pages about real people. */
export const NoIndex = () => <meta name="robots" content="noindex, nofollow" />

export function TopBar() {
  return (
    <header className="bg-zone text-white">
      <div className="mx-auto max-w-5xl px-4 py-1.5"><Link to="/" className="inline-flex min-h-12 items-center text-lg font-extrabold">RosterReel</Link></div>
    </header>
  )
}

/** Names the browser tab and starts at the top, like loading a new page would. */
export function usePage(title: string | undefined) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    if (title) document.title = `${title} | RosterReel`
  }, [title])
}

/** The next thing to do, always within thumb's reach. */
export function BottomBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <p className="text-[15px] leading-snug" aria-live="polite">{note}</p>
        {children}
      </div>
    </div>
  )
}
