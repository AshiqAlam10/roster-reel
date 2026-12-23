import type { ReactNode } from 'react'
import type { Source } from '../lib/project'
import type { Clip } from '../lib/rubric'
import { clock } from '../lib/time'

interface Props {
  sources: Source[]
  clips: Clip[]
  /** Name of the file being checked, if any. */
  checking: string
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  /** Marked plays are saved somewhere safe, so closing a video doesn't lose them. */
  keepsPlays?: boolean
  children?: ReactNode
}

export function FootageStep({ sources, clips, checking, onAdd, onRemove, keepsPlays, children }: Props) {
  const missing = [...new Set(clips.map((c) => c.sourceId))].filter((id) => !sources.some((s) => s.id === id))
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl">Add your match footage</h1>
      <p className="mt-3">
        Pick videos from this device. Film from behind the end line works best because coaches can see the whole play develop. If your
        club uses Hudl, download the match file first.
      </p>
      <label className="mt-6 flex min-h-32 cursor-pointer flex-col items-center justify-center border-4 border-white bg-court p-5 text-center text-lg font-bold has-focus-visible:outline-3 has-focus-visible:outline-ink">
        Choose videos
        <span className="text-[15px] font-medium">Nothing is uploaded</span>
        <input
          type="file" accept="video/*" multiple className="sr-only"
          onChange={(e) => {
            onAdd([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
      </label>
      {children}
      <p role="status" className={checking ? 'mt-4 truncate font-semibold' : ''}>{checking && `Checking ${checking}…`}</p>
      {missing.length > 0 && (
        <p className="mt-5 border-l-4 border-court bg-white p-3">
          You marked plays last time in {missing.map((id) => id.slice(0, id.lastIndexOf(':'))).join(', ')}. Choose the same file again to get them back.
        </p>
      )}
      <ul className="mt-6">
        {sources.map((s) => {
          const n = clips.filter((c) => c.sourceId === s.id).length
          return (
            <li key={s.id} className="flex items-center justify-between gap-3 border-t border-line py-2">
              <span className="min-w-0">
                <b className="block truncate">{s.name}</b>
                <span className="text-[15px]">{clock(s.duration)}{n > 0 && `, ${n} marked`}</span>
                {s.portrait && (
                  <span className="block text-[15px]">Filmed upright, so your reel will have bars at the sides. Next time, turn the phone sideways.</span>
                )}
              </span>
              <button
                className="btn text-alert"
                onClick={() => (!n || keepsPlays || confirm(`Remove ${s.name} and its ${n} marked plays?`)) && onRemove(s.id)}
              >
                {keepsPlays ? 'Close' : 'Remove'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
