import { useState } from 'react'
import { Problem } from '../components/ui'
import { useStore } from './context'
import { useAction } from './hooks'
import type { Invite } from './store'

const NAMES: Record<Invite['as'], string> = { director: 'Director', coach: 'Coach', guardian: 'Parent or guardian', athlete: 'Athlete' }
export const inviteName = (as: Invite['as']) => NAMES[as]

/** Buttons that each make a one-time link, then offer the phone's share sheet or copying. */
export function InviteMaker<T extends Invite['as']>({ kinds, make, message, onMade }: { kinds: T[]; make: (kind: T) => Promise<string>; message: string; onMade: () => void }) {
  const { paths } = useStore()
  const [link, setLink] = useState<{ url: string; as: T }>()
  const [copied, setCopied] = useState(false)
  const { busy, error, run } = useAction()
  const text = `${message} The link works once, for 14 days.`

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-3">
        {kinds.map((kind) => (
          <button
            key={kind} className="btn-line" disabled={busy}
            onClick={() => void run(async () => {
              setCopied(false)
              setLink({ url: `${location.origin}${paths.join}/${await make(kind)}`, as: kind })
              onMade()
            })}
          >
            Invite {NAMES[kind].toLowerCase()}
          </button>
        ))}
      </div>
      <Problem className="mt-4">{error}</Problem>
      {link && (
        <div className="mt-5 border-4 border-white bg-court p-4">
          <p className="font-bold">{NAMES[link.as]} link ready</p>
          <p className="mt-1">Send it to one person. It works once, for 14 days, and won’t be shown again after you leave this page.</p>
          <input aria-label="Invite link" className="field mt-3" readOnly value={link.url} onFocus={(e) => e.target.select()} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {'share' in navigator && (
              <button className="btn-go" onClick={() => void navigator.share({ title: 'RosterReel invite', text, url: link.url }).catch(() => undefined)}>Share link</button>
            )}
            <button
              className={'share' in navigator ? 'btn-key' : 'btn-go'}
              onClick={() => navigator.clipboard.writeText(`${text} ${link.url}`).then(() => setCopied(true), () => setCopied(false))}
            >
              Copy message
            </button>
            <span role="status" className="font-semibold">{copied && 'Copied'}</span>
          </div>
        </div>
      )}
    </>
  )
}
