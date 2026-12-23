import { useState } from 'react'
import { Link } from 'react-router'
import { useStore } from './context'

/** The live page's address, ready to send to a college coach. */
export function PublicLink({ shareId, name }: { shareId: string; name: string }) {
  const { paths } = useStore()
  const [copied, setCopied] = useState(false)
  const path = paths.share(shareId)
  const url = location.origin + path
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Link className="btn-line" to={path}>See the page</Link>
      {'share' in navigator && <button className="btn-line" onClick={() => void navigator.share({ title: name, url }).catch(() => undefined)}>Share it</button>}
      <button className="btn-line" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>Copy link</button>
      <span role="status" className="font-semibold">{copied && 'Copied'}</span>
    </div>
  )
}
